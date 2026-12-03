import {useEffect, useState} from "react";

export type OperationalItem = {
  id:number; code:string; year:number; source:string; reference_date:string;
  created:string; created_by:string; batch:string; data_sha256:string;
  data:Record<string,string|number|null>;
  eligibility:{eligible:boolean; reasons:string[]; missing_predictors:string[]};
};
type Request = (path:string, options?:RequestInit)=>Promise<any>;

export function useOperationalRecords(request:Request) {
  const [items,setItems]=useState<OperationalItem[]>([]);
  const [total,setTotal]=useState(0);
  const [page,setPage]=useState(1);
  const [search,setSearch]=useState("");
  const [year,setYear]=useState("");
  const [department,setDepartment]=useState("");
  const [eligibility,setEligibility]=useState("all");
  const [revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const pageSize=50;
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    const params=new URLSearchParams({page:String(page),page_size:String(pageSize),search,eligibility});
    if(year)params.set("year",year);
    if(department)params.set("department",department);
    setLoading(true);setError("");
    const timer=window.setTimeout(()=>{
      request(`/data/records-page?${params}`,{signal:controller.signal})
        .then(result=>{if(active){const last=Math.max(1,Math.ceil(result.total/pageSize));if(page>last){setPage(last);return}setItems(result.items);setTotal(result.total)}})
        .catch((e:Error)=>{if(active){setError(e.message);setItems([]);setTotal(0)}})
        .finally(()=>{if(active)setLoading(false)});
    },300);
    return ()=>{active=false;window.clearTimeout(timer);controller.abort()};
  },[request,page,search,year,department,eligibility,revision]);
  return {items,total,page,pageSize,search,year,department,eligibility,loading,error,setPage,
    setSearch:(v:string)=>{setPage(1);setSearch(v)},setYear:(v:string)=>{setPage(1);setYear(v)},
    setDepartment:(v:string)=>{setPage(1);setDepartment(v)},setEligibility:(v:string)=>{setPage(1);setEligibility(v)},
    refresh:()=>setRevision(n=>n+1)};
}

type ControlsProps = {records:ReturnType<typeof useOperationalRecords>};
export function OperationalFilters({records:r}:ControlsProps) {
  return <div className="municipality-filters">
    <label>Municipio o código<input type="search" value={r.search} maxLength={100} onChange={e=>r.setSearch(e.target.value)} placeholder="Nombre o código"/></label>
    <label>Año<input type="number" min="1900" max="2100" value={r.year} onChange={e=>r.setYear(e.target.value)}/></label>
    <label>Departamento (código)<input inputMode="numeric" maxLength={2} value={r.department} onChange={e=>r.setDepartment(e.target.value)} placeholder="Ej. 20"/></label>
    <label>Elegibilidad<select value={r.eligibility} onChange={e=>r.setEligibility(e.target.value)}><option value="all">Todos</option><option value="eligible">Elegibles</option><option value="ineligible">No elegibles</option></select></label>
    <button type="button" className="secondary" onClick={()=>{r.setSearch("");r.setYear("");r.setDepartment("");r.setEligibility("all")}}>Limpiar filtros</button>
  </div>;
}

export function OperationalPagination({records:r}:ControlsProps) {
  const pages=Math.max(1,Math.ceil(r.total/r.pageSize));
  return <div className="data-actions" aria-label="Paginación de registros">
    <span role="status">{r.loading?"Cargando…":`${r.total?Math.min((r.page-1)*r.pageSize+1,r.total):0}–${Math.min(r.page*r.pageSize,r.total)} de ${r.total} registros · Página ${r.page} de ${pages}`}</span>
    <button type="button" className="secondary" disabled={r.loading||r.page<=1} onClick={()=>r.setPage(r.page-1)}>Anterior</button>
    <button type="button" className="secondary" disabled={r.loading||r.page>=pages} onClick={()=>r.setPage(r.page+1)}>Siguiente</button>
  </div>;
}
