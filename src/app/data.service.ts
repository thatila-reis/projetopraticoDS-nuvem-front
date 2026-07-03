import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';

type RegistroApi = Record<string, any>;

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private readonly apiUrl = (window as any).ENTRIX_API_URL || 'http://localhost:8080/api';

  condominioNome = 'Vale do Aco Pallace';

  usuarios = [
    { nome: 'Ana Sindica', email: 'sindico@email.com', senha: '123456', perfil: 'Sindico' },
    { nome: 'Marcos Lima', email: 'marcos@email.com', senha: '123456', perfil: 'Morador', apartamento: '101' },
    { nome: 'Joao Pereira', email: 'joao@portaria.com', senha: '123456', perfil: 'Porteiro' }
  ];

  usuarioAtual: any | null = this.lerUsuarioAtual();

  pessoas: any[] = [];
  moradores: any[] = [];
  apartamentos: any[] = [];
  visitantes: any[] = [];
  encomendas: any[] = [];
  porteiros: any[] = [];
  avisos: any[] = [];
  torres: any[] = [];
  registros: any[] = [];
  movimentacoes: any[] = [];

  constructor(private readonly http: HttpClient) {
    void this.carregarPessoas();
  }

  async carregarTudo() {
    await Promise.allSettled([
      this.carregarPessoas(),
      this.carregarApartamentos(),
      this.carregarMoradores(),
      this.carregarVisitantes(),
      this.carregarEncomendas(),
      this.carregarPorteiros(),
      this.carregarAvisos(),
      this.carregarTorres(),
      this.carregarMovimentacoes()
    ]);
  }

  get perfilAtual() {
    return this.usuarioAtual?.perfil || 'Visitante';
  }

  get ehSindico() {
    return this.perfilAtual === 'Sindico';
  }

  get ehPorteiro() {
    return this.perfilAtual === 'Porteiro';
  }

  get ehMorador() {
    return this.perfilAtual === 'Morador';
  }

  get apartamentoAtual() {
    return this.usuarioAtual?.apartamento || '101';
  }

  normalizarApartamento(valor: unknown) {
    return String(valor || '').trim().toLowerCase().split(/\s*-\s*/)[0];
  }

  mesmoApartamento(valor: unknown, referencia = this.apartamentoAtual) {
    return this.normalizarApartamento(valor) === this.normalizarApartamento(referencia);
  }

  apartamentoCadastrado(valor: unknown) {
    const apartamento = this.normalizarApartamento(valor);
    return !!apartamento && this.apartamentos.some(item => this.normalizarApartamento(item.numero) === apartamento);
  }

  get moradoresDoApartamentoAtual() {
    return this.moradores.filter(morador => this.mesmoApartamento(morador.apartamento));
  }

  get visitantesDoApartamentoAtual() {
    return this.visitantes.filter(visitante => this.mesmoApartamento(visitante.apartamento));
  }

  get encomendasDoApartamentoAtual() {
    return this.encomendas.filter(encomenda => this.mesmoApartamento(encomenda.apartamento));
  }

  get movimentacoesDoApartamentoAtual() {
    return this.movimentacoes.filter(movimentacao => this.mesmoApartamento(movimentacao.apartamento));
  }

  get torreAtual() {
    const apartamento = this.apartamentos.find(item => this.mesmoApartamento(item.numero));
    return apartamento?.torre || '';
  }

  get avisosVisiveis() {
    if (this.ehSindico) {
      return this.avisos;
    }

    const publicados = this.avisos.filter(aviso => aviso.status === 'Publicado');
    if (this.ehPorteiro) {
      return publicados;
    }

    if (this.ehMorador) {
      const torreAtual = this.normalizarTexto(this.torreAtual);
      return publicados.filter(aviso => {
        const publico = this.normalizarTexto(aviso.publico);
        return publico === 'todos' || (!!torreAtual && publico === torreAtual);
      });
    }

    return [];
  }

  async emailCadastrado(email: string) {
    const emailFormatado = email.trim().toLowerCase();
    await this.carregarPessoas().catch(() => []);
    return this.usuarios.some(usuario => usuario.email.toLowerCase() === emailFormatado) ||
      this.pessoas.some(pessoa => pessoa.email.toLowerCase() === emailFormatado);
  }

  async validarLogin(email: string, senha: string) {
    const emailFormatado = email.trim().toLowerCase();
    await this.carregarPessoas().catch(() => []);

    const pessoa = this.pessoas.find(item =>
      item.email.toLowerCase() === emailFormatado &&
      (item.senha || '123456') === senha
    );

    if (pessoa) {
      await this.carregarMoradores().catch(() => []);
      const morador = this.moradores.find(item => item.__pessoaId === pessoa.__id);
      this.definirUsuarioAtual({
        nome: pessoa.nome,
        email: pessoa.email,
        perfil: pessoa.tipo || 'Morador',
        pessoaId: pessoa.__id,
        apartamento: morador?.apartamento
      });
      return true;
    }

    const usuario = this.usuarios.find(item =>
      item.email.toLowerCase() === emailFormatado &&
      item.senha === senha
    );

    if (usuario) {
      this.definirUsuarioAtual(usuario);
      return true;
    }

    return false;
  }

  sair() {
    this.usuarioAtual = null;
    localStorage.removeItem('entrix_usuario_atual');
  }

  podeAcessar(rota: string) {
    const caminho = rota.replace(/^\//, '');
    if (!caminho || caminho === 'dashboard' || caminho === 'login') {
      return true;
    }

    if (this.ehSindico) {
      return true;
    }

    const rotasPorteiro = ['pessoas', 'moradores', 'visitantes', 'entrada-saida', 'encomendas', 'avisos', 'relatorio'];
    const rotasMorador = ['moradores', 'visitantes', 'entrada-saida', 'encomendas', 'avisos', 'relatorio'];

    if (this.ehPorteiro) {
      return rotasPorteiro.includes(caminho);
    }

    if (this.ehMorador) {
      return rotasMorador.includes(caminho);
    }

    return false;
  }

  podeCadastrarTipo(tipo: string) {
    if (this.ehSindico) {
      return true;
    }
    if (this.ehPorteiro) {
      return ['Morador', 'Visitante', 'Porteiro'].includes(tipo);
    }
    if (this.ehMorador) {
      return ['Morador', 'Visitante'].includes(tipo);
    }
    return false;
  }

  private definirUsuarioAtual(usuario: RegistroApi) {
    this.usuarioAtual = {
      nome: usuario['nome'],
      email: usuario['email'],
      perfil: usuario['perfil'] || usuario['tipo'] || 'Morador',
      pessoaId: usuario['pessoaId'] || usuario['__id'],
      apartamento: usuario['apartamento']
    };
    localStorage.setItem('entrix_usuario_atual', JSON.stringify(this.usuarioAtual));
  }

  private normalizarTexto(valor: unknown) {
    return String(valor || '').trim().toLowerCase();
  }

  private lerUsuarioAtual() {
    const salvo = localStorage.getItem('entrix_usuario_atual');
    return salvo ? JSON.parse(salvo) : null;
  }

  loginExisteLocal(email: string, senha: string) {
    const emailFormatado = email.trim().toLowerCase();
    return this.usuarios.some(usuario =>
      usuario.email.toLowerCase() === emailFormatado &&
      usuario.senha === senha
    );
  }

  async cadastrarUsuario(nome: string, email: string, senha: string) {
    if (await this.emailCadastrado(email)) {
      return false;
    }

    this.usuarios.push({
      nome,
      email: email.trim().toLowerCase(),
      senha,
      perfil: 'Morador'
    });

    await this.criarPessoa({
      nome,
      cpf: 'Nao informado',
      telefone: 'Nao informado',
      email: email.trim().toLowerCase(),
      senha,
      tipo: 'Morador',
      status: 'Ativo'
    });

    this.definirUsuarioAtual({
      nome,
      email: email.trim().toLowerCase(),
      perfil: 'Morador'
    });

    return true;
  }

  async carregarPessoas() {
    const pessoas = await this.get<RegistroApi[]>('pessoas');
    this.pessoas = pessoas.map(pessoa => ({
      __id: pessoa['idPessoa'],
      nome: pessoa['nome'] ?? '',
      cpf: pessoa['cpf'] ?? '',
      telefone: pessoa['telefone'] ?? 'Nao informado',
      email: pessoa['login'] ?? '',
      senha: pessoa['senha'] ?? '123456',
      tipo: pessoa['tipo'] ?? 'Morador',
      status: pessoa['status'] ?? 'Ativo'
    }));
    return this.pessoas;
  }

  async criarPessoa(item: RegistroApi) {
    const pessoa = await this.post<RegistroApi>('pessoas', this.pessoaPayload(item));
    await this.atualizarVinculoTipo({
      ...item,
      __id: pessoa['idPessoa']
    });
    await this.recarregarPessoaETipo(item['tipo']);
    return this.pessoas;
  }

  async atualizarPessoa(item: RegistroApi) {
    await this.put('pessoas', item['__id'], this.pessoaPayload(item));
    this.aplicarPessoaLocal(item);
    void this.atualizarVinculoTipo(item)
      .then(() => this.carregarPessoas())
      .catch(() => this.carregarPessoas().catch(() => []));
    return this.pessoas;
  }

  async removerPessoa(item: RegistroApi) {
    await this.removerPessoaPorId(item['__id']);
    await this.recarregarCadastroPessoas();
    return this.pessoas;
  }

  async transformarEmSindico(item: RegistroApi) {
    const atualizado = {
      ...item,
      tipo: 'Sindico'
    };
    await this.put('pessoas', item['__id'], this.pessoaPayload(atualizado));
    this.aplicarPessoaLocal(atualizado);

    void this.garantirVinculoSindico(item['__id'])
      .then(() => this.carregarPessoas())
      .catch(() => this.carregarPessoas().catch(() => []));
    return this.pessoas;
  }

  async carregarApartamentos() {
    const apartamentos = await this.get<RegistroApi[]>('apartamentos');
    this.apartamentos = apartamentos.map(apartamento => ({
      __id: apartamento['idApartamento'],
      numero: apartamento['identificacao'] ?? '',
      torre: apartamento['idTorre']?.descricao ?? apartamento['idTorre']?.numero ?? '',
      andar: apartamento['andar'] ?? '',
      vagas: apartamento['vagas'] ?? '',
      status: apartamento['status'] ?? 'Ocupado'
    }));
    return this.apartamentos;
  }

  async carregarTorres() {
    const torres = await this.get<RegistroApi[]>('torres');
    this.torres = torres.map(torre => ({
      __id: torre['idTorre'],
      numero: torre['numero'],
      descricao: torre['descricao'] ?? `Torre ${torre['numero']}`
    }));
    return this.torres;
  }

  async criarApartamento(item: RegistroApi) {
    await this.post('apartamentos', await this.apartamentoPayload(item));
    return this.carregarApartamentos();
  }

  async atualizarApartamento(item: RegistroApi) {
    await this.put('apartamentos', item['__id'], await this.apartamentoPayload(item));
    return this.carregarApartamentos();
  }

  async removerApartamento(item: RegistroApi) {
    await this.delete('apartamentos', item['__id']);
    return this.carregarApartamentos();
  }

  async carregarMoradores() {
    const moradores = await this.get<RegistroApi[]>('moradores');
    this.moradores = moradores.map(morador => ({
      __id: morador['idMorador'],
      __pessoaId: morador['idPessoaProprietaria']?.idPessoa,
      nome: morador['idPessoaProprietaria']?.nome ?? '',
      cpf: morador['idPessoaProprietaria']?.cpf ?? '',
      apartamento: morador['idApartamento']?.identificacao ?? '',
      telefone: morador['idPessoaProprietaria']?.telefone ?? 'Nao informado',
      email: morador['idPessoaProprietaria']?.login ?? '',
      status: morador['idPessoaProprietaria']?.status ?? 'Ativo'
    }));
    return this.moradores;
  }

  async criarMorador(item: RegistroApi) {
    await this.post('moradores', await this.moradorPayload(item));
    await this.atualizarStatusApartamento(item['apartamento'], 'Ocupado');
    await Promise.allSettled([this.carregarMoradores(), this.carregarPessoas(), this.carregarApartamentos()]);
    return this.moradores;
  }

  async atualizarMorador(item: RegistroApi) {
    const apartamentoAnterior = this.moradores.find(morador => morador.__id === item['__id'])?.apartamento;
    await this.put('moradores', item['__id'], await this.moradorPayload(item));
    await this.atualizarStatusApartamento(item['apartamento'], 'Ocupado');
    if (apartamentoAnterior && !this.mesmoApartamento(apartamentoAnterior, item['apartamento'])) {
      await this.atualizarStatusApartamentoConformeMoradores(apartamentoAnterior, item['__id']);
    }
    await Promise.allSettled([this.carregarMoradores(), this.carregarPessoas(), this.carregarApartamentos()]);
    return this.moradores;
  }

  async removerMorador(item: RegistroApi) {
    const apartamento = item['apartamento'];
    if (item['__pessoaId']) {
      await this.removerPessoaPorId(item['__pessoaId']);
      await this.atualizarStatusApartamentoConformeMoradores(apartamento);
      await this.carregarTudo();
      return this.moradores;
    }
    await this.delete('moradores', item['__id']);
    await this.atualizarStatusApartamentoConformeMoradores(apartamento);
    await Promise.allSettled([this.carregarMoradores(), this.carregarApartamentos()]);
    return this.moradores;
  }

  async carregarVisitantes() {
    const visitantes = await this.get<RegistroApi[]>('visitantes');
    this.visitantes = visitantes.map(visitante => {
      const observacao = visitante['observacao'] ?? 'Autorizado';
      const partes = String(observacao).split('|');
      return {
        __id: visitante['idVisitante'],
        __pessoaId: visitante['pessoa']?.idPessoa,
        nome: visitante['pessoa']?.nome ?? '',
        documento: visitante['pessoa']?.cpf ?? '',
        apartamento: partes[1] ?? '',
        morador: partes[2] ?? '',
        entrada: partes[3] ?? '',
        status: partes[0] ?? 'Autorizado'
      };
    });
    return this.visitantes;
  }

  async criarVisitante(item: RegistroApi) {
    await this.post('visitantes', await this.visitantePayload(item));
    await Promise.allSettled([this.carregarVisitantes(), this.carregarPessoas()]);
    return this.visitantes;
  }

  async atualizarVisitante(item: RegistroApi) {
    await this.put('visitantes', item['__id'], await this.visitantePayload(item));
    await Promise.allSettled([this.carregarVisitantes(), this.carregarPessoas()]);
    return this.visitantes;
  }

  async removerVisitante(item: RegistroApi) {
    if (item['__pessoaId']) {
      await this.removerPessoaPorId(item['__pessoaId']);
      await this.carregarTudo();
      return this.visitantes;
    }
    await this.delete('visitantes', item['__id']);
    return this.carregarVisitantes();
  }

  async carregarEncomendas() {
    const [encomendas, moradores] = await Promise.all([
      this.get<RegistroApi[]>('encomendas'),
      this.get<RegistroApi[]>('moradores').catch(() => [])
    ]);
    this.encomendas = encomendas.map(encomenda => {
      const partes = String(encomenda['descricao'] ?? '').split('|');
      const apartamento = partes[2] || this.apartamentoDoMorador(encomenda['morador'], moradores);
      return {
        __id: encomenda['idEncomenda'],
        __pessoaId: encomenda['morador']?.idPessoa,
        codigo: partes[0] || String(encomenda['idEncomenda'] ?? ''),
        destinatario: encomenda['morador']?.nome ?? '',
        apartamento,
        tipo: partes[1] || 'Pacote',
        recebimento: encomenda['dataRecebimento'] ?? '',
        status: partes[3] || 'Na portaria'
      };
    });
    return this.encomendas;
  }

  async criarEncomenda(item: RegistroApi) {
    await this.post('encomendas', await this.encomendaPayload(item));
    return this.carregarEncomendas();
  }

  async atualizarEncomenda(item: RegistroApi) {
    await this.put('encomendas', item['__id'], await this.encomendaPayload(item));
    return this.carregarEncomendas();
  }

  async removerEncomenda(item: RegistroApi) {
    await this.delete('encomendas', item['__id']);
    return this.carregarEncomendas();
  }

  async carregarPorteiros() {
    const porteiros = await this.get<RegistroApi[]>('porteiros');
    this.porteiros = porteiros.map(porteiro => ({
      __id: porteiro['idPorteiro'],
      __pessoaId: porteiro['pessoa']?.idPessoa,
      nome: porteiro['pessoa']?.nome ?? '',
      cpf: porteiro['pessoa']?.cpf ?? '',
      telefone: porteiro['pessoa']?.telefone ?? 'Nao informado',
      turno: porteiro['turno'] ?? 'Diurno',
      status: porteiro['pessoa']?.status ?? 'Ativo'
    }));
    return this.porteiros;
  }

  async criarPorteiro(item: RegistroApi) {
    await this.post('porteiros', await this.porteiroPayload(item));
    await Promise.allSettled([this.carregarPorteiros(), this.carregarPessoas()]);
    return this.porteiros;
  }

  async atualizarPorteiro(item: RegistroApi) {
    await this.put('porteiros', item['__id'], await this.porteiroPayload(item));
    await Promise.allSettled([this.carregarPorteiros(), this.carregarPessoas()]);
    return this.porteiros;
  }

  async removerPorteiro(item: RegistroApi) {
    if (item['__pessoaId']) {
      await this.removerPessoaPorId(item['__pessoaId']);
      await this.carregarTudo();
      return this.porteiros;
    }
    await this.delete('porteiros', item['__id']);
    return this.carregarPorteiros();
  }

  async carregarAvisos() {
    const avisos = await this.get<RegistroApi[]>('avisos');
    this.avisos = avisos.map(aviso => {
      const partes = String(aviso['descricao'] ?? '').split('|');
      const estruturado = partes.length >= 6;
      return {
        __id: aviso['idAviso'],
        titulo: estruturado ? partes[0] : aviso['descricao'] ?? '',
        publico: estruturado ? partes[1] : 'Todos',
        data: estruturado ? partes[2] : '',
        prioridade: estruturado ? partes[3] : 'Normal',
        status: estruturado ? partes[4] : 'Publicado',
        descricao: estruturado ? partes.slice(5).join('|') : aviso['descricao'] ?? ''
      };
    });
    return this.avisos;
  }

  async criarAviso(item: RegistroApi) {
    await this.post('avisos', this.avisoPayload(item));
    return this.carregarAvisos();
  }

  async atualizarAviso(item: RegistroApi) {
    await this.put('avisos', item['__id'], this.avisoPayload(item));
    return this.carregarAvisos();
  }

  async removerAviso(item: RegistroApi) {
    await this.delete('avisos', item['__id']);
    return this.carregarAvisos();
  }

  async carregarMovimentacoes() {
    const movimentacoes = await this.get<RegistroApi[]>('movimentacoes');
    this.movimentacoes = movimentacoes.map(movimentacao => ({
      __id: movimentacao['idMovimentacao'],
      __pessoaId: movimentacao['morador']?.idPessoa,
      pessoa: movimentacao['morador']?.nome ?? '',
      tipo: movimentacao['tipo'] === 'SAIDA' ? 'Saida' : 'Entrada',
      categoria: movimentacao['categoria'] ?? movimentacao['morador']?.tipo ?? 'Morador',
      apartamento: movimentacao['idApartamento']?.identificacao ?? '',
      data: movimentacao['data'] ?? '',
      horario: movimentacao['hora'] ?? '',
      status: movimentacao['status'] ?? (movimentacao['tipo'] === 'SAIDA' ? 'Saiu' : 'Dentro do condominio')
    }));
    this.registros = this.movimentacoes.map(item => ({
      data: `${item['data']} ${item['horario']}`,
      tipo: item['tipo'],
      descricao: `${item['tipo']} de ${item['pessoa']}`,
      apartamento: item['apartamento'],
      status: item['status']
    }));
    return this.movimentacoes;
  }

  async criarMovimentacao(item: RegistroApi) {
    await this.post('movimentacoes', await this.movimentacaoPayload(item));
    return this.carregarMovimentacoes();
  }

  async atualizarMovimentacao(item: RegistroApi) {
    await this.put('movimentacoes', item['__id'], await this.movimentacaoPayload(item));
    return this.carregarMovimentacoes();
  }

  async removerMovimentacao(item: RegistroApi) {
    await this.delete('movimentacoes', item['__id']);
    return this.carregarMovimentacoes();
  }

  async pessoaCadastradaComo(nome: string, tipo: string) {
    await this.carregarPessoas();
    return this.pessoas.some(pessoa =>
      pessoa.nome.trim().toLowerCase() === nome.trim().toLowerCase() &&
      pessoa.tipo === tipo
    );
  }

  private async removerPessoaPorId(idPessoa: number) {
    if (!idPessoa) {
      return;
    }

    const [
      movimentacoes,
      encomendas,
      visitantes,
      moradores,
      porteiros,
      sindicos,
      apartamentos
    ] = await Promise.all([
      this.get<RegistroApi[]>('movimentacoes').catch(() => []),
      this.get<RegistroApi[]>('encomendas').catch(() => []),
      this.get<RegistroApi[]>('visitantes').catch(() => []),
      this.get<RegistroApi[]>('moradores').catch(() => []),
      this.get<RegistroApi[]>('porteiros').catch(() => []),
      this.get<RegistroApi[]>('sindicos').catch(() => []),
      this.get<RegistroApi[]>('apartamentos').catch(() => [])
    ]);

    const tarefas: Promise<unknown>[] = [];

    for (const movimentacao of movimentacoes) {
      if (movimentacao['morador']?.idPessoa === idPessoa) {
        tarefas.push(this.delete('movimentacoes', movimentacao['idMovimentacao']));
      }
    }

    for (const encomenda of encomendas) {
      if (encomenda['morador']?.idPessoa === idPessoa) {
        tarefas.push(this.delete('encomendas', encomenda['idEncomenda']));
      }
    }

    for (const visitante of visitantes) {
      if (visitante['pessoa']?.idPessoa === idPessoa) {
        tarefas.push(this.delete('visitantes', visitante['idVisitante']));
      }
    }

    for (const morador of moradores) {
      if (morador['idPessoaProprietaria']?.idPessoa === idPessoa) {
        tarefas.push(this.delete('moradores', morador['idMorador']));
      }
    }

    for (const porteiro of porteiros) {
      if (porteiro['pessoa']?.idPessoa === idPessoa) {
        tarefas.push(this.delete('porteiros', porteiro['idPorteiro']));
      }
    }

    for (const sindico of sindicos) {
      if (sindico['pessoa']?.idPessoa === idPessoa) {
        tarefas.push(this.delete('sindicos', sindico['id']));
      }
    }

    await Promise.allSettled(tarefas);

    const apartamentosDaPessoa = apartamentos.filter(apartamento =>
      apartamento['idPessoaProprietario']?.idPessoa === idPessoa
    );

    for (const apartamento of apartamentosDaPessoa) {
      await this.delete('apartamentos', apartamento['idApartamento']).catch(() => undefined);
    }

    await this.delete('pessoas', idPessoa);
  }

  private async get<T>(endpoint: string) {
    return firstValueFrom(this.http.get<T>(`${this.apiUrl}/${endpoint}`).pipe(timeout(5000)));
  }

  private async post<T = RegistroApi>(endpoint: string, body: RegistroApi) {
    return firstValueFrom(this.http.post<T>(`${this.apiUrl}/${endpoint}`, body).pipe(timeout(5000)));
  }

  private async put(endpoint: string, id: number, body: RegistroApi) {
    return firstValueFrom(this.http.put(`${this.apiUrl}/${endpoint}/${id}`, body).pipe(timeout(5000)));
  }

  private async delete(endpoint: string, id: number) {
    return firstValueFrom(this.http.delete(`${this.apiUrl}/${endpoint}/${id}`).pipe(timeout(5000)));
  }

  private pessoaPayload(item: RegistroApi) {
    return {
      nome: item['nome'],
      login: item['email'] || item['login'] || item['nome'],
      senha: item['senha'] || '123456',
      cpf: item['cpf'],
      tipo: item['tipo'] || 'Morador',
      telefone: item['telefone'] || 'Nao informado',
      status: item['status'] || 'Ativo'
    };
  }

  private aplicarPessoaLocal(item: RegistroApi) {
    const id = Number(item['__id'] || item['idPessoa']);
    const indice = this.pessoas.findIndex(pessoa =>
      Number(pessoa['__id']) === id ||
      (pessoa.nome === item['nome'] && pessoa.cpf === item['cpf'])
    );

    const atualizada = {
      __id: id || item['__id'],
      nome: item['nome'] ?? '',
      cpf: item['cpf'] ?? '',
      telefone: item['telefone'] ?? 'Nao informado',
      email: item['email'] || item['login'] || item['nome'] || '',
      senha: item['senha'] || '123456',
      tipo: item['tipo'] || 'Morador',
      status: item['status'] || 'Ativo'
    };

    if (indice >= 0) {
      this.pessoas[indice] = {
        ...this.pessoas[indice],
        ...atualizada
      };
    }
  }

  private async pessoaPorNomeCpf(nome: string, cpf = 'Nao informado', tipo = 'Morador', dados: RegistroApi = {}) {
    const pessoas = await this.get<RegistroApi[]>('pessoas');
    const cpfValido = cpf && cpf !== 'Nao informado';
    const nomeNormalizado = this.normalizarTexto(nome);
    const existente = pessoas.find(pessoa =>
      this.normalizarTexto(pessoa['nome']) === nomeNormalizado || (cpfValido && pessoa['cpf'] === cpf)
    );

    if (existente) {
      const tipoAtual = existente['tipo'] || 'Morador';
      const tipoFinal = tipoAtual === 'Sindico' && tipo === 'Morador' ? 'Sindico' : tipo;
      if (tipoAtual !== tipoFinal || dados['telefone'] || dados['email'] || dados['status']) {
        return firstValueFrom(this.http.put<RegistroApi>(`${this.apiUrl}/pessoas/${existente['idPessoa']}`, {
          ...existente,
          tipo: tipoFinal,
          telefone: dados['telefone'] || existente['telefone'] || 'Nao informado',
          login: dados['email'] || existente['login'] || existente['nome'],
          status: dados['status'] || existente['status'] || 'Ativo'
        }));
      }
      return existente;
    }

    return firstValueFrom(this.http.post<RegistroApi>(`${this.apiUrl}/pessoas`, {
      nome: nome.trim(),
      login: nome.trim().toLowerCase().replace(/\s+/g, '.'),
      senha: '123456',
      cpf,
      tipo,
      telefone: dados['telefone'] || 'Nao informado',
      status: dados['status'] || 'Ativo'
    }));
  }

  private async primeiraPessoa() {
    const pessoas = await this.get<RegistroApi[]>('pessoas');
    if (pessoas.length) {
      return pessoas[0];
    }
    return this.pessoaPorNomeCpf('Morador Padrao', '000.000.000-00', 'Morador');
  }

  private async primeiraTorre(nome = 'Torre A') {
    const torres = await this.get<RegistroApi[]>('torres');
    if (torres.length) {
      return torres[0];
    }
    return firstValueFrom(this.http.post<RegistroApi>(`${this.apiUrl}/torres`, {
      numero: 1,
      descricao: nome
    }));
  }

  private async primeiroApartamento(identificacao = '101') {
    const apartamentos = await this.get<RegistroApi[]>('apartamentos');
    const identificacaoNormalizada = this.normalizarApartamento(identificacao);
    const existente = apartamentos.find(apartamento =>
      this.normalizarApartamento(apartamento['identificacao']) === identificacaoNormalizada
    );
    if (existente) {
      return existente;
    }
    throw new Error('Apartamento nao cadastrado.');
  }

  private async atualizarStatusApartamento(identificacao: unknown, status: 'Ocupado' | 'Livre') {
    const apartamentos = await this.get<RegistroApi[]>('apartamentos');
    const identificacaoNormalizada = this.normalizarApartamento(identificacao);
    const apartamento = apartamentos.find(item =>
      this.normalizarApartamento(item['identificacao']) === identificacaoNormalizada
    );

    if (!apartamento || apartamento['status'] === status) {
      return;
    }

    await this.put('apartamentos', apartamento['idApartamento'], {
      ...apartamento,
      status
    });
  }

  private async atualizarStatusApartamentoConformeMoradores(identificacao: unknown, ignorarMoradorId?: number) {
    const apartamentoNormalizado = this.normalizarApartamento(identificacao);
    if (!apartamentoNormalizado) {
      return;
    }

    const moradores = await this.get<RegistroApi[]>('moradores').catch(() => []);
    const aindaTemMorador = moradores.some(morador =>
      Number(morador['idMorador']) !== Number(ignorarMoradorId || 0) &&
      this.normalizarApartamento(morador['idApartamento']?.identificacao) === apartamentoNormalizado
    );

    await this.atualizarStatusApartamento(identificacao, aindaTemMorador ? 'Ocupado' : 'Livre');
  }

  private async apartamentoPayload(item: RegistroApi) {
    return {
      identificacao: item['numero'],
      idPessoaProprietario: { idPessoa: (await this.primeiraPessoa())['idPessoa'] },
      idTorre: { idTorre: (await this.primeiraTorre(item['torre']))['idTorre'] },
      andar: Number(item['andar'] || 0),
      vagas: Number(item['vagas'] || 0),
      status: item['status'] || 'Ocupado'
    };
  }

  private async moradorPayload(item: RegistroApi) {
    return {
      idApartamento: { idApartamento: (await this.primeiroApartamento(item['apartamento']))['idApartamento'] },
      idPessoaProprietaria: { idPessoa: (await this.pessoaPorNomeCpf(item['nome'], item['cpf'], 'Morador', item))['idPessoa'] }
    };
  }

  private async visitantePayload(item: RegistroApi) {
    const pessoaId = item['__pessoaId'];
    const pessoa = pessoaId
      ? await firstValueFrom(this.http.put<RegistroApi>(`${this.apiUrl}/pessoas/${pessoaId}`, {
          ...this.pessoaPayload({
            nome: item['nome'],
            cpf: item['documento'],
            telefone: item['telefone'] || 'Nao informado',
            email: item['email'] || item['nome'],
            tipo: 'Visitante',
            status: 'Ativo'
          }),
          idPessoa: pessoaId
        }).pipe(timeout(5000)))
      : await this.pessoaPorNomeCpf(item['nome'], item['documento'], 'Visitante', {
          ...item,
          cpf: item['documento'],
          status: 'Ativo'
        });

    return {
      observacao: `${item['status'] || 'Autorizado'}|${item['apartamento'] || ''}|${item['morador'] || ''}|${item['entrada'] || ''}`,
      pessoa: { idPessoa: pessoa['idPessoa'] || pessoaId }
    };
  }

  private avisoPayload(item: RegistroApi) {
    const limpar = (valor: unknown) => String(valor || '').replace(/\|/g, '/').trim();
    return {
      descricao: [
        limpar(item['titulo']),
        limpar(item['publico'] || 'Todos'),
        limpar(item['data']),
        limpar(item['prioridade'] || 'Normal'),
        limpar(item['status'] || 'Publicado'),
        limpar(item['descricao'] || item['titulo'])
      ].join('|')
    };
  }

  private async encomendaPayload(item: RegistroApi) {
    const data = this.dataIso(item['recebimento']);
    const morador = await this.moradorDaEncomenda(item);
    const apartamento = item['apartamento'] || this.apartamentoDoMorador(morador, await this.get<RegistroApi[]>('moradores').catch(() => []));
    return {
      descricao: `${item['codigo'] || ''}|${item['tipo'] || 'Pacote'}|${apartamento || ''}|${item['status'] || 'Na portaria'}`,
      dataRecebimento: data,
      dataEntrega: data,
      morador: { idPessoa: morador['idPessoa'] }
    };
  }

  private apartamentoDoMorador(pessoa: RegistroApi | undefined, moradores: RegistroApi[]) {
    if (!pessoa) {
      return '';
    }

    const idPessoa = Number(pessoa['idPessoa']);
    const nome = String(pessoa['nome'] || '').trim().toLowerCase();
    const morador = moradores.find(item =>
      Number(item['idPessoaProprietaria']?.idPessoa) === idPessoa ||
      String(item['idPessoaProprietaria']?.nome || '').trim().toLowerCase() === nome
    );

    return morador?.['idApartamento']?.identificacao ?? '';
  }

  private async moradorDaEncomenda(item: RegistroApi) {
    const [pessoas, moradores] = await Promise.all([
      this.get<RegistroApi[]>('pessoas'),
      this.get<RegistroApi[]>('moradores').catch(() => [])
    ]);
    const nome = String(item['destinatario'] || '').trim().toLowerCase();
    const apartamento = this.normalizarApartamento(item['apartamento']);

    const vinculo = moradores.find(morador => {
      const mesmoNome = String(morador['idPessoaProprietaria']?.nome || '').trim().toLowerCase() === nome;
      const mesmoApto = !apartamento || this.normalizarApartamento(morador['idApartamento']?.identificacao) === apartamento;
      return mesmoNome && mesmoApto;
    });

    if (vinculo?.['idPessoaProprietaria']) {
      return vinculo['idPessoaProprietaria'];
    }

    const pessoa = pessoas.find(itemPessoa =>
      String(itemPessoa['nome'] || '').trim().toLowerCase() === nome &&
      (itemPessoa['tipo'] || 'Morador') === 'Morador'
    );

    if (pessoa) {
      await this.garantirVinculoMorador(pessoa['idPessoa'], item['apartamento'], moradores);
      return pessoa;
    }

    const novoMorador = await this.pessoaPorNomeCpf(item['destinatario'], 'Nao informado', 'Morador');
    await this.garantirVinculoMorador(novoMorador['idPessoa'], item['apartamento'], moradores);
    return novoMorador;
  }

  private async garantirVinculoMorador(idPessoa: number, apartamento: string, moradores: RegistroApi[]) {
    if (!idPessoa || !apartamento) {
      return;
    }

    const jaExiste = moradores.some(morador =>
      Number(morador['idPessoaProprietaria']?.idPessoa) === Number(idPessoa)
    );

    if (jaExiste) {
      return;
    }

    await this.post('moradores', {
      idApartamento: { idApartamento: (await this.primeiroApartamento(apartamento))['idApartamento'] },
      idPessoaProprietaria: { idPessoa }
    });
  }

  private async atualizarVinculoTipo(item: RegistroApi) {
    if (!item['__id']) {
      return;
    }

    if (item['tipo'] === 'Morador') {
      const moradores = await this.get<RegistroApi[]>('moradores').catch(() => []);
      const jaExiste = moradores.some(morador => morador['idPessoaProprietaria']?.idPessoa === item['__id']);
      if (!jaExiste) {
        await this.post('moradores', {
          idApartamento: { idApartamento: (await this.primeiroApartamento(item['apartamento'] || this.apartamentoAtual))['idApartamento'] },
          idPessoaProprietaria: { idPessoa: item['__id'] }
        });
      }
    }

    if (item['tipo'] === 'Visitante') {
      const visitantes = await this.get<RegistroApi[]>('visitantes').catch(() => []);
      const jaExiste = visitantes.some(visitante => visitante['pessoa']?.idPessoa === item['__id']);
      if (!jaExiste) {
        await this.post('visitantes', {
          observacao: `Autorizado|${item['apartamento'] || this.apartamentoAtual}|${item['morador'] || ''}|`,
          pessoa: { idPessoa: item['__id'] }
        });
      }
    }

    if (item['tipo'] === 'Porteiro') {
      const porteiros = await this.get<RegistroApi[]>('porteiros').catch(() => []);
      const jaExiste = porteiros.some(porteiro => porteiro['pessoa']?.idPessoa === item['__id']);
      if (!jaExiste) {
        await this.post('porteiros', {
          pessoa: { idPessoa: item['__id'] }
        });
      }
    }

    if (item['tipo'] === 'Sindico') {
      await this.garantirVinculoSindico(item['__id']);
      const moradores = await this.get<RegistroApi[]>('moradores').catch(() => []);
      await this.garantirVinculoMorador(item['__id'], item['apartamento'], moradores);
    }
  }

  private async garantirVinculoSindico(idPessoa: number) {
    const sindicos = await this.get<RegistroApi[]>('sindicos').catch(() => []);
    const jaExiste = sindicos.some(sindico => Number(sindico['pessoa']?.idPessoa) === Number(idPessoa));
    if (!jaExiste) {
      await this.post('sindicos', {
        pessoa: { idPessoa }
      });
    }
  }

  private async recarregarPessoaETipo(tipo: string) {
    const chamadas = [this.carregarPessoas()];

    if (tipo === 'Morador') {
      chamadas.push(this.carregarMoradores());
    }

    if (tipo === 'Visitante') {
      chamadas.push(this.carregarVisitantes());
    }

    if (tipo === 'Porteiro') {
      chamadas.push(this.carregarPorteiros());
    }

    if (tipo === 'Sindico') {
      chamadas.push(this.get<RegistroApi[]>('sindicos').catch(() => []));
    }

    await Promise.allSettled(chamadas);
  }

  private async recarregarCadastroPessoas() {
    await this.comLimiteDeTempo(this.carregarPessoas());
  }

  private async comLimiteDeTempo<T>(acao: Promise<T>, tempoMs = 8000) {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        acao,
        new Promise<void>(resolve => {
          timeoutId = setTimeout(resolve, tempoMs);
        })
      ]);
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }

  private async porteiroPayload(item: RegistroApi) {
    if (item['__pessoaId']) {
      await this.put('pessoas', item['__pessoaId'], this.pessoaPayload({
        ...item,
        tipo: 'Porteiro',
        email: item['email'] || item['login'] || item['nome']
      }));

      return {
        pessoa: { idPessoa: item['__pessoaId'] },
        turno: item['turno'] || 'Diurno'
      };
    }

    return {
      pessoa: { idPessoa: (await this.pessoaPorNomeCpf(item['nome'], item['cpf'], 'Porteiro', item))['idPessoa'] },
      turno: item['turno'] || 'Diurno'
    };
  }

  private async movimentacaoPayload(item: RegistroApi) {
    return {
      data: this.dataIso(item['data'] || item['dataRegistro']),
      hora: item['horario'],
      tipo: item['tipo'] === 'Saida' ? 'SAIDA' : 'ENTRADA',
      categoria: item['categoria'] || 'Morador',
      status: item['status'] || (item['tipo'] === 'Saida' ? 'Saiu' : 'Dentro do condominio'),
      idApartamento: { idApartamento: (await this.primeiroApartamento(item['apartamento']))['idApartamento'] },
      morador: { idPessoa: (await this.pessoaPorNomeCpf(item['pessoa'], 'Nao informado', item['categoria'] || 'Morador'))['idPessoa'] }
    };
  }

  private dataIso(valor: string) {
    if (!valor) {
      return new Date().toISOString().slice(0, 10);
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return valor;
    }

    const partes = valor.split('/');
    if (partes.length === 3) {
      return `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`;
    }

    return valor;
  }
}
