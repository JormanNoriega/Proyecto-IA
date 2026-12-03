import React, {useEffect, useRef, useState} from "react";
import * as L from "leaflet";
import {createLeafletMap} from "./leafletMap";

type Territory = {code:string; name:string; kind?:string};
type Facility = {osm_type:string; osm_id:number; name:string; kind:string; latitude:number; longitude:number};
type Base = {id:number; name:string; municipality_code:string; municipality:string; department:string; latitude:number; longitude:number; coordinate_source:string; nit:string|null; address:string|null; phone:string|null; contact_name:string|null; geo_status:string; geo_review?:{message:string}};

const emptyForm = {name:"",municipality_code:"",latitude:"",longitude:"",coordinate_source:"",coordinates_confirmed:false,nit:"",address:"",phone:"",contact_name:""};

function BaseMap({latitude,longitude,onPick,department,municipality,request}:{latitude:string; longitude:string; onPick:(lat:number,lon:number)=>void; department:string; municipality:string; request:(path:string, options?:RequestInit)=>Promise<any>}) {
  const container=useRef<HTMLDivElement>(null);
  const map=useRef<L.Map|null>(null);
  const marker=useRef<L.Marker|null>(null);
  const onPickRef=useRef(onPick);
  const [mapError,setMapError]=useState(false);
  onPickRef.current=onPick;
  useEffect(()=>{
    if(!container.current)return;
    const m=createLeafletMap(container.current,()=>{if(++errors>=3)setMapError(true)});
    let errors=0;
    m.on("click",e=>onPickRef.current(e.latlng.lat,((e.latlng.lng+180)%360+360)%360-180));
    map.current=m;
    return ()=>{marker.current?.remove();marker.current=null;m.remove();map.current=null};
  },[]);
  const [outlineError,setOutlineError]=useState("");
  const [municipalityOutlineError,setMunicipalityOutlineError]=useState("");
  useEffect(()=>{
    const m=map.current;if(!m)return;
    let active=true;let layer:L.GeoJSON|undefined;
    setOutlineError("");
    request(`/geography/departments/${encodeURIComponent(department)}`).then(feature=>{
      if(!active)return;
      layer=L.geoJSON(feature,{style:{color:"#315e54",weight:2.5,fill:false}}).addTo(m);
      if(!municipality&&layer.getBounds().isValid())m.fitBounds(layer.getBounds(),{padding:[40,40],maxZoom:9});
    }).catch(()=>{if(active)setOutlineError("No está disponible el contorno del departamento.")});
    return ()=>{active=false;layer?.remove()};
  },[department,municipality,request]);
  useEffect(()=>{
    const m=map.current;if(!m)return;
    let active=true;let layer:L.GeoJSON|undefined;
    setMunicipalityOutlineError("");
    if(municipality.startsWith(department)&&municipality)request(`/geography/municipalities/${encodeURIComponent(municipality)}`).then(feature=>{
      if(!active)return;
      layer=L.geoJSON(feature,{style:{color:"#b15c22",weight:3,fill:false}}).addTo(m);
      if(layer.getBounds().isValid())m.fitBounds(layer.getBounds(),{padding:[40,40],maxZoom:10});
    }).catch(()=>{if(active)setMunicipalityOutlineError("No se pudo mostrar el contorno del municipio seleccionado.")});
    return ()=>{active=false;layer?.remove()};
  },[department,municipality,request]);
  useEffect(()=>{
    const lat=Number(latitude),lon=Number(longitude);
    if(!map.current||!latitude.trim()||!longitude.trim()||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){
      marker.current?.remove();marker.current=null;return;
    }
    if(!marker.current) {
      const pin=document.createElement("span");
      pin.className="journey-priority-pin";
      pin.innerHTML='<svg viewBox="0 0 32 44" aria-hidden="true"><path d="M16 1C7.7 1 1 7.7 1 16c0 10.2 15 26 15 26s15-15.8 15-26C31 7.7 24.3 1 16 1z" fill="currentColor" stroke="white" stroke-width="1.5"/><circle cx="16" cy="16" r="6.4" fill="white"/></svg>';
      marker.current=L.marker([lat,lon],{icon:L.divIcon({className:"",html:pin,iconSize:[28,39],iconAnchor:[14,38]}),title:"Ubicación seleccionada",keyboard:false}).addTo(map.current);
    }
    else marker.current.setLatLng([lat,lon]);
  },[latitude,longitude]);
  return <><div ref={container} className="base-map" role="region" aria-label="Mapa para seleccionar la ubicación de la base. También puedes escribir las coordenadas en el formulario."/>
    {mapError&&<p className="base-map-warning" role="status">Algunos recursos del mapa no cargaron. Revisa la conexión o introduce las coordenadas manualmente.</p>}
    {outlineError&&<p className="base-map-warning" role="status">{outlineError}</p>}
    {municipalityOutlineError&&<p className="base-map-warning" role="status">{municipalityOutlineError}</p>}
  </>;
}

export default function Bases({request, json}:{request:(path:string, options?:RequestInit)=>Promise<any>; json:(body:unknown)=>RequestInit}) {
  const [departments,setDepartments]=useState<Territory[]>([]);
  const [municipalities,setMunicipalities]=useState<Territory[]>([]);
  const [bases,setBases]=useState<Base[]>([]);
  const [department,setDepartment]=useState("20");
  const departmentRef=useRef(department);
  departmentRef.current=department;
  const [form,setForm]=useState(emptyForm);
  const [osmSelected,setOsmSelected]=useState(false);
  const [locating,setLocating]=useState(false);
  const locateAttempt=useRef(0);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [validation,setValidation]=useState<{status:string;message:string}|null>(null);
  const [validating,setValidating]=useState(false);
  const [validationAttempt,setValidationAttempt]=useState(0);
  const [facilities,setFacilities]=useState<Facility[]>([]);
  const [facilityMessage,setFacilityMessage]=useState("");
  const [searchingFacilities,setSearchingFacilities]=useState(false);
  const visibleBases=bases.filter(b=>b.municipality_code===form.municipality_code);
  const reload=()=>request("/bases").then(setBases);
  useEffect(()=>{request("/territories").then(data=>setDepartments(data.departments)).catch(e=>setError(e.message));reload().catch(e=>setError(e.message))},[]);
  useEffect(()=>{
    let active=true;
    setMunicipalities([]);
    setFacilities([]);
    setFacilityMessage("");
    setForm(f=>({...f,municipality_code:"",coordinates_confirmed:false}));
    request(`/territories?department=${department}`).then(data=>{if(active)setMunicipalities(data.items)}).catch(e=>{if(active)setError(e.message)});
    return ()=>{active=false};
  },[department]);
  async function searchFacilities() {
    const searchedDepartment=department;
    setSearchingFacilities(true);setFacilityMessage("");setFacilities([]);
    try {
      const data=await request(`/geography/departments/${encodeURIComponent(searchedDepartment)}/health-facilities`);
      if(searchedDepartment!==departmentRef.current)return;
      setFacilities(data.items);
      const date=data.fetched_at?new Date(data.fetched_at).toLocaleString("es-CO"):"fecha desconocida";
      setFacilityMessage(`${data.items.length} establecimientos encontrados${data.possibly_truncated?" (el resultado puede estar incompleto)":""}. ${data.stale?`No se pudo actualizar: mostrando copia guardada del ${date}, que puede estar desactualizada.`:data.cached?`Copia local consultada el ${date}.`:`Consulta realizada el ${date}.`} Revisa su ubicación y disponibilidad; OpenStreetMap no es un registro oficial.`);
    } catch(e) {if(searchedDepartment===departmentRef.current)setFacilityMessage((e as Error).message)}
    finally {setSearchingFacilities(false)}
  }
  async function selectFacility(f:Facility) {
    const attempt=++locateAttempt.current;
    const selectedDepartment=department;
    setOsmSelected(true);setLocating(true);setValidation(null);
    setForm(current=>({...current,name:f.name,municipality_code:"",latitude:String(f.latitude),longitude:String(f.longitude),coordinate_source:`OpenStreetMap ${f.osm_type}/${f.osm_id}`,coordinates_confirmed:false}));
    setMessage("Establecimiento seleccionado. Identificando el municipio…");
    document.getElementById("base-registration")?.scrollIntoView({behavior:"smooth"});
    try {
      const params=new URLSearchParams({latitude:String(f.latitude),longitude:String(f.longitude)});
      const result=await request(`/geography/departments/${encodeURIComponent(selectedDepartment)}/locate-municipality?${params}`);
      if(attempt!==locateAttempt.current||selectedDepartment!==departmentRef.current)return;
      if(result.municipality) {
        setForm(current=>({...current,municipality_code:result.municipality.code,coordinates_confirmed:false}));
        setMessage(`Municipio identificado: ${result.municipality.name}. Revisa y confirma la ubicación antes de guardar.`);
      } else setMessage("No se pudo identificar un único municipio. Cancela la selección para registrar la base manualmente.");
    } catch {
      if(attempt===locateAttempt.current&&selectedDepartment===departmentRef.current)setMessage("No se pudo identificar el municipio automáticamente. Cancela la selección para registrar la base manualmente.");
    } finally {if(attempt===locateAttempt.current)setLocating(false)}
  }
  function cancelFacility() {
    locateAttempt.current++;
    setOsmSelected(false);setLocating(false);setValidation(null);setMessage("");
    setForm(current=>({...current,name:"",municipality_code:"",latitude:"",longitude:"",coordinate_source:"",coordinates_confirmed:false}));
  }
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    setValidation(null);
    setValidating(false);
    if(!form.municipality_code||!form.latitude.trim()||!form.longitude.trim())return;
    const lat=Number(form.latitude),lon=Number(form.longitude);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){
      setValidation({status:"RANGO_INVALIDO",message:"Las coordenadas están fuera del rango permitido: latitud entre −90 y 90, longitud entre −180 y 180."});
      return;
    }
    setValidating(true);
    const timer=window.setTimeout(()=>request("/geography/validate",{...json({municipality_code:form.municipality_code,latitude:lat,longitude:lon}),signal:controller.signal})
      .then(result=>{if(active)setValidation(result)}).catch((error:unknown)=>{if(active)setValidation({status:"ERROR",message:`No se pudo comprobar la ubicación: ${error instanceof Error ? error.message : "error de conexión"}.`})}).finally(()=>{if(active)setValidating(false)}),400);
    return ()=>{active=false;window.clearTimeout(timer);controller.abort()};
  },[form.municipality_code,form.latitude,form.longitude,validationAttempt]);
  async function save(e:React.FormEvent) {
    e.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      await request("/bases",json({...form,latitude:Number(form.latitude),longitude:Number(form.longitude)}));
      locateAttempt.current++;setOsmSelected(false);setLocating(false);setValidation(null);
      setForm({...emptyForm,municipality_code:form.municipality_code});
      await reload(); setMessage("Base registrada. Su disponibilidad se definirá en cada jornada.");
    } catch(e) {setError((e as Error).message)} finally {setBusy(false)}
  }
  return <>
    <div className="heading-row"><div><h1>Bases operativas</h1><p>Registra los puntos desde los que podrían salir las brigadas.</p></div></div>
    {error&&<div className="alert" role="alert">{error}</div>}
    {message&&<div className="success" role="status">{message}</div>}
    <div className="two-cols">
      <form className="panel" id="base-registration" onSubmit={save}>
        <div className="panel-title"><div><h2>Registrar una base</h2><p>Introduce una ubicación verificada; el municipio no necesita tener datos de IA.</p></div></div>
        {osmSelected&&<div className="info-box"><p>Los datos de OpenStreetMap están bloqueados para conservar la referencia seleccionada. Revisa la ubicación antes de guardar.</p><button type="button" className="secondary" onClick={cancelFacility}>Cancelar selección</button></div>}
        <div className="form-grid base-locked-fields">
          <label>Nombre de la base<input required disabled={osmSelected} maxLength={160} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
          <label>Departamento<select disabled={osmSelected} value={department} onChange={e=>{locateAttempt.current++;setDepartment(e.target.value)}}>{departments.map(d=><option key={d.code} value={d.code}>{d.name}</option>)}</select></label>
          <label>Municipio<select required disabled={osmSelected} value={form.municipality_code} onChange={e=>{locateAttempt.current++;setForm({...form,municipality_code:e.target.value,coordinates_confirmed:false})}}><option value="">Selecciona un municipio</option>{municipalities.map(m=><option key={m.code} value={m.code}>{m.name} · {m.code}{m.kind && m.kind!=="Municipio"?` (${m.kind})`:""}</option>)}</select></label>
          <label>Latitud<input required disabled={osmSelected} type="number" step="any" min="-90" max="90" aria-describedby="location-validation" aria-invalid={validation?.status==="FUERA_DE_DEPARTAMENTO"||validation?.status==="FUERA_DE_MUNICIPIO"||validation?.status==="RANGO_INVALIDO"} value={form.latitude} onChange={e=>{locateAttempt.current++;setForm({...form,latitude:e.target.value,coordinates_confirmed:false})}}/></label>
          <label>Longitud<input required disabled={osmSelected} type="number" step="any" min="-180" max="180" aria-describedby="location-validation" aria-invalid={validation?.status==="FUERA_DE_DEPARTAMENTO"||validation?.status==="FUERA_DE_MUNICIPIO"||validation?.status==="RANGO_INVALIDO"} value={form.longitude} onChange={e=>{locateAttempt.current++;setForm({...form,longitude:e.target.value,coordinates_confirmed:false})}}/></label>
          <label>Fuente de coordenadas<input required disabled={osmSelected} maxLength={200} value={form.coordinate_source} onChange={e=>setForm({...form,coordinate_source:e.target.value})} placeholder="Ej. verificación en terreno"/></label>
        </div>
        <div className="lab-heading"><h2>Información de contacto <span className="subtle">(opcional)</span></h2><p>Usa datos institucionales o autorizados; serán visibles para los usuarios de la aplicación.</p></div>
        <div className="form-grid">
          <label>NIT de la institución<input maxLength={30} value={form.nit} onChange={e=>setForm({...form,nit:e.target.value})} placeholder="Incluye dígito de verificación si aplica"/></label>
          <label>Dirección<input maxLength={200} value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
          <label>Teléfono de contacto<input type="tel" maxLength={40} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
          <label>Responsable o contacto<input maxLength={160} value={form.contact_name} onChange={e=>setForm({...form,contact_name:e.target.value})}/></label>
        </div>
        <div id="location-validation" className={`location-status ${validation?.status==="VALIDADA"?"location-status-valid":validation?"location-status-warning":""}`} role="status" aria-live="polite">
          <strong>{validating?"Comprobando ubicación…":validation?.status==="VALIDADA"?"Ubicación verificada":validation?"No se puede guardar esta ubicación":"Ubicación pendiente"}</strong>
          <p>{validating?"Consultando los límites departamental y municipal.":validation?validation.message:"Selecciona municipio y coordenadas para comprobar la ubicación con el MGN 2025."}</p>
          {validation?.status==="ERROR"?<button type="button" onClick={()=>setValidationAttempt(n=>n+1)}>Reintentar comprobación</button>:validation&&validation.status!=="VALIDADA"&&<p>{osmSelected?"Cancela la selección para revisar o registrar otra ubicación.":"Revisa el municipio o selecciona otro punto; si falta la geometría o está cerca del límite, solicita revisión."}</p>}
        </div>
        <label className="base-confirm-location"><input type="checkbox" required checked={form.coordinates_confirmed} onChange={e=>setForm({...form,coordinates_confirmed:e.target.checked})}/><span>Confirmo que revisé la ubicación de esta base.</span></label>
        <div className="lab-actions"><button className="primary" disabled={busy||locating||validating||!form.municipality_code||!form.coordinates_confirmed||validation?.status!=="VALIDADA"}>{busy?"Guardando…":"Guardar base"}</button></div>
      </form>
      <div className="base-side">
        <section className="panel">
          <h2>Hospitales de OpenStreetMap</h2>
          <p className="footnote">Busca en el departamento seleccionado. Confirma el municipio y verifica la ubicación antes de guardar el establecimiento como base para una jornada.</p>
          <button type="button" className="secondary" disabled={searchingFacilities} onClick={searchFacilities}>{searchingFacilities?"Buscando...":"Buscar establecimientos"}</button>
          {facilityMessage&&<p role="status" className="footnote">{facilityMessage}</p>}
          {facilities.length>0&&<div className="version-list">{facilities.map(f=><div key={`${f.osm_type}:${f.osm_id}`}>
            <span><strong>{f.name}</strong><small>{f.kind} · {f.latitude.toFixed(5)}, {f.longitude.toFixed(5)} · OSM {f.osm_type}/{f.osm_id}</small></span>
            <button type="button" className="secondary" onClick={()=>selectFacility(f)}>Usar como base</button>
          </div>)}</div>}
        </section>
        <section className="panel"><h2>Ubicación de la base</h2><p className="subtle">{osmSelected?"Ubicación de OpenStreetMap bloqueada. Cancela la selección para escoger otro punto.":"Acércate y haz clic en el mapa para completar las coordenadas. También puedes escribirlas a la izquierda."}</p>
          <BaseMap department={department} municipality={form.municipality_code} request={request} latitude={form.latitude} longitude={form.longitude} onPick={(lat,lon)=>{if(osmSelected)return;locateAttempt.current++;setForm(f=>({...f,latitude:lat.toFixed(6),longitude:lon.toFixed(6),coordinate_source:f.coordinate_source||"Selección manual en mapa OpenStreetMap",coordinates_confirmed:false}))}}/>
          {validation&&validation.status!=="VALIDADA"&&<div className="location-status location-status-warning" role="status"><strong>Revisa el punto seleccionado</strong><p>{validation.message}</p></div>}
          <p className="footnote">Verde: departamento. Naranja: municipio seleccionado. Los contornos son simplificados; la comprobación usa la geometría original del MGN, que no certifica límites jurídicos.</p>
        </section>
        <section className="panel"><h2>Bases del municipio seleccionado</h2><p className="subtle">Registrar una base no confirma brigadas disponibles.</p>
          {!form.municipality_code?<p className="empty">Selecciona un municipio para consultar sus bases.</p>:!visibleBases.length?<p className="empty">No hay bases registradas en este municipio.</p>:<div className="version-list">{visibleBases.map(b=><div key={b.id}><span><strong>{b.name}</strong><small>{b.municipality}, {b.department}<br/>{b.latitude}, {b.longitude} · {b.coordinate_source}<br/>Estado: {b.geo_status}{b.geo_review&&<> · Revisión actual: {b.geo_review.message}</>}{b.address&&<><br/>Dirección: {b.address}</>}{b.nit&&<><br/>NIT: {b.nit}</>}{b.phone&&<><br/>Teléfono: {b.phone}</>}{b.contact_name&&<><br/>Contacto: {b.contact_name}</>}</small></span></div>)}</div>}
        </section>
      </div>
    </div>
  </>;
}
