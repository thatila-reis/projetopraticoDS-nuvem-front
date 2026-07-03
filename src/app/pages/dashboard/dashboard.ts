import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DataService } from '../../data.service';

@Component({
selector:'app-dashboard',

standalone:true,

imports:[CommonModule],

templateUrl:'./dashboard.html',

styleUrl:'./dashboard.css'
})

export class Dashboard implements OnInit {

constructor(
private router:Router,
public data:DataService
){}

async ngOnInit(){
await this.data.carregarTudo();
}

get apartamentos(){
return this.data.ehMorador ? 1 : this.data.apartamentos.length;
}

get condominio(){
return this.data.condominioNome;
}

get perfil(){
return this.data.perfilAtual;
}

get pessoas(){
return this.data.pessoas.length;
}

get movimentacoes(){
return this.data.ehMorador ? this.data.movimentacoesDoApartamentoAtual.length : this.data.movimentacoes.length;
}

get visitantes(){
return this.data.ehMorador ? this.data.visitantesDoApartamentoAtual.length : this.data.visitantes.length;
}

get encomendas(){
return this.data.ehMorador ? this.data.encomendasDoApartamentoAtual.length : this.data.encomendas.length;
}

get porteiros(){
return this.data.porteiros.length;
}

get moradores(){
return this.data.ehMorador ? this.data.moradoresDoApartamentoAtual.length : this.data.moradores.length;
}

get avisos(){
return this.data.avisosVisiveis.filter(aviso => aviso.status === 'Publicado').length;
}

abrir(
rota:string
){
if(!this.data.podeAcessar(rota)){
return;
}
this.router.navigate([
rota
]);
}

pode(rota:string){
return this.data.podeAcessar(rota);
}

sair(){
this.data.sair();
this.router.navigate([
'/login'
]);
}

}
