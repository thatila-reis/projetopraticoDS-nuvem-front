import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';

import { Moradores } from './pages/moradores/moradores';
import { Pessoas } from './pages/pessoas/pessoas';
import { Visitantes } from './pages/visitantes/visitantes';
import { Encomendas } from './pages/encomendas/encomendas';
import { EntradaSaida } from './pages/entrada-saida/entrada-saida';

import { Apartamentos } from './pages/apartamentos/apartamentos';
import { Porteiros } from './pages/porteiros/porteiros';
import { Avisos } from './pages/avisos/avisos';

import { Relatorio } from './pages/relatorio/relatorio';
import { DataService } from './data.service';

const perfilGuard: CanActivateFn = (route) => {
const data=inject(DataService);
const router=inject(Router);
const caminho=route.routeConfig?.path || 'dashboard';

if(!data.usuarioAtual){
router.navigate(['/login']);
return false;
}

if(data.podeAcessar(caminho)){
return true;
}

router.navigate(['/dashboard']);
return false;
};

export const routes: Routes = [

{
path:'',
component: Login
},

{
path:'dashboard',
component: Dashboard,
canActivate:[perfilGuard]
},

{
path:'login',
component: Login
},

{
path:'moradores',
component: Moradores,
canActivate:[perfilGuard]
},

{
path:'pessoas',
component: Pessoas,
canActivate:[perfilGuard]
},

{
path:'visitantes',
component: Visitantes,
canActivate:[perfilGuard]
},

{
path:'entrada-saida',
component: EntradaSaida,
canActivate:[perfilGuard]
},

{
path:'encomendas',
component: Encomendas,
canActivate:[perfilGuard]
},

{
path:'apartamentos',
component: Apartamentos,
canActivate:[perfilGuard]
},

{
path:'porteiros',
component: Porteiros,
canActivate:[perfilGuard]
},

{
path:'avisos',
component: Avisos,
canActivate:[perfilGuard]
},

{
path:'relatorio',
component: Relatorio,
canActivate:[perfilGuard]
},

{
path:'**',
redirectTo:'dashboard'
}

];
