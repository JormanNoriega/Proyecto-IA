import {expect, test, type Page, type Route} from "@playwright/test";

const facility = (id=1, name="Hospital de prueba") => ({
  osm_type:"node", osm_id:id, name, kind:"hospital", latitude:10.46, longitude:-73.25,
});
const facilities = (items=[facility()]) => ({
  items, fetched_at:"2026-01-01T12:00:00Z", cached:false, stale:false,
});
const priorities = (name="Municipio inicial", year=2021, code="20001") => ({
  model:`Modelo ${name}`,
  items:[{cod_mpio:code, nom_mpio:name, cod_dpto:code.slice(0,2), a_o:year,
    poblacion:1000, pct_rural_disperso:20, nbi_rural:30, n_resguardos:1,
    es_hub:0, probability:.7, latitud:10.46, longitud:-73.25}],
});
const marker = (page:Page, name="Hospital de prueba") =>
  page.getByLabel(`${name}, establecimiento de OpenStreetMap no registrado como base`, {exact:true});

// Responses are controlled at the HTTP boundary; the real React app and Leaflet run.
async function setup(page:Page) {
  await page.route("https://tile.openstreetmap.org/**", route=>route.fulfill({
    contentType:"image/png",
    body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=", "base64"),
  }));
  await page.route("**/api/v1/**", async route=>{
    const path=new URL(route.request().url()).pathname.replace("/api/v1","");
    let json:unknown;
    if(path==="/auth/me")json={username:"prueba",role:"operador"};
    else if(path==="/catalog")json={departments:["20","05"],years:[2021,2020,2019]};
    else if(path==="/operational-catalog")json={departments:["20","05"],years:[2026]};
    else if(path==="/bases")json=[];
    else if(path==="/priorities"||path==="/operational-priorities")json=priorities();
    else if(path.endsWith("/health-facilities"))json=facilities();
    else if(path.startsWith("/geography/"))json={type:"FeatureCollection",features:[]};
    else throw new Error(`API sin simular: ${path}`);
    await route.fulfill({json});
  });
  await page.goto("/");
  await expect(marker(page)).toBeVisible();
  await expect(page.getByRole("button",{name:"Actualizar establecimientos",exact:true})).toBeEnabled();
  await expect(page.getByRole("cell",{name:"Municipio inicial 20001"})).toBeVisible();
}

function deferred<T>() {
  let resolve!:(value:T)=>void;
  const promise=new Promise<T>(done=>{resolve=done});
  return {promise,resolve};
}

async function hold(page:Page, pattern:string) {
  const arrived=deferred<Route>();
  const release=deferred<void>();
  const finished=deferred<void>();
  await page.route(pattern, async route=>{
    arrived.resolve(route);
    await release.promise;
    finished.resolve();
  });
  return {
    route:arrived.promise,
    async respond(json:unknown, status=200) {
      await (await arrived.promise).fulfill({json,status});
      release.resolve();
      await finished.promise;
    },
    async fail() {
      await (await arrived.promise).abort("failed");
      release.resolve();
      await finished.promise;
    },
  };
}

test("actualizar conserva marcadores durante la espera y después de un fallo de red", async ({page})=>{
  await setup(page);
  const pending=await hold(page,"**/health-facilities?refresh=true");
  await page.getByRole("button",{name:"Actualizar establecimientos",exact:true}).click();
  await pending.route;
  await expect(page.getByRole("button",{name:"Actualizando…",exact:true})).toBeDisabled();
  await expect(marker(page)).toBeVisible();
  await pending.fail();
  await expect(page.getByRole("status")).toContainText("Se conservan los resultados anteriores");
  await expect(marker(page)).toBeVisible();
  await expect(page.getByRole("button",{name:"Actualizar establecimientos",exact:true})).toBeEnabled();
});

test("la respuesta nueva sustituye marcadores y una respuesta válida vacía los elimina", async ({page})=>{
  await setup(page);
  const pending=await hold(page,"**/health-facilities?refresh=true");
  await page.getByRole("button",{name:"Actualizar establecimientos",exact:true}).click();
  await pending.route;
  await expect(marker(page)).toBeVisible();
  await pending.respond(facilities([facility(2,"Hospital actualizado")]));
  await expect(marker(page,"Hospital actualizado")).toBeVisible();
  await expect(marker(page)).toHaveCount(0);
  await page.route("**/health-facilities?refresh=true",route=>route.fulfill({json:facilities([])}));
  await page.getByRole("button",{name:"Actualizar establecimientos",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("0 establecimientos");
  await expect(marker(page,"Hospital actualizado")).toHaveCount(0);
});

test("cambiar departamento descarta marcadores y respuestas del departamento anterior", async ({page})=>{
  await setup(page);
  const old=await hold(page,"**/departments/20/health-facilities?refresh=true");
  const current=await hold(page,"**/departments/05/health-facilities");
  await page.getByRole("button",{name:"Actualizar establecimientos",exact:true}).click();
  await old.route;
  await page.getByRole("combobox",{name:"Departamento",exact:true}).selectOption("05");
  await current.route;
  await expect(marker(page)).toHaveCount(0);
  await old.respond(facilities([facility(3,"Hospital obsoleto")]));
  await expect(marker(page,"Hospital obsoleto")).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Actualizando…",exact:true})).toBeDisabled();
  await current.respond(facilities([facility(4,"Hospital Antioquia")]));
  await expect(marker(page,"Hospital Antioquia")).toBeVisible();
  await expect(marker(page,"Hospital obsoleto")).toHaveCount(0);
});

test("ocultar durante la consulta impide que reaparezcan marcadores; mostrar vuelve a cargar", async ({page})=>{
  await setup(page);
  const pending=await hold(page,"**/health-facilities?refresh=true");
  await page.getByRole("button",{name:"Actualizar establecimientos",exact:true}).click();
  await pending.route;
  await page.getByLabel("Mostrar establecimientos de salud").uncheck();
  await expect(marker(page)).toHaveCount(0);
  await pending.respond(facilities([facility(5,"Hospital oculto")]));
  await expect(marker(page,"Hospital oculto")).toHaveCount(0);
  await page.getByLabel("Mostrar establecimientos de salud").check();
  await expect(marker(page)).toBeVisible();
  await expect(marker(page,"Hospital oculto")).toHaveCount(0);
});

for(const result of ["success","error"] as const) {
  test(`los filtros ignoran una respuesta antigua (${result}) sin finalizar la carga actual`, async ({page})=>{
    await setup(page);
    // Simulate a transport that ignores cancellation as well: the active guard
    // must protect state even if the old response is already in flight.
    await page.evaluate(()=>{
      const original=window.fetch;
      window.fetch=(input,init)=>original(input,{...init,signal:undefined});
    });
    const old=await hold(page,"**/priorities?department=20&year=2020");
    const current=await hold(page,"**/priorities?department=20&year=2019");
    await page.getByRole("combobox",{name:"Año",exact:true}).selectOption("2020");
    await old.route;
    await expect(page.getByRole("cell",{name:"Municipio inicial 20001"})).toHaveCount(0);
    await page.getByRole("combobox",{name:"Año",exact:true}).selectOption("2019");
    await current.route;
    const received=page.waitForResponse("**/priorities?department=20&year=2020");
    await old.respond(result==="success"?priorities("Obsoleto",2020):{detail:"Error antiguo"},result==="success"?200:503);
    await (await received).finished();
    await expect(page.getByText("Cargando…",{exact:true})).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("cell",{name:/Obsoleto/})).toHaveCount(0);
    await current.respond(priorities("Vigente",2019));
    await expect(page.getByRole("cell",{name:"Vigente 20001"})).toBeVisible();
    await expect(page.getByText("Modelo Vigente",{exact:true})).toBeVisible();
  });
}

test("una respuesta histórica tardía no reemplaza datos operativos del nuevo departamento", async ({page})=>{
  await setup(page);
  await page.evaluate(()=>{
    const original=window.fetch;
    window.fetch=(input,init)=>original(input,{...init,signal:undefined});
  });
  const old=await hold(page,"**/priorities?department=05&year=2021");
  await page.getByRole("combobox",{name:"Departamento",exact:true}).selectOption("05");
  await old.route;
  await page.route("**/operational-priorities?department=05&year=2026",
    route=>route.fulfill({json:priorities("Operativo vigente",2026,"05001")}));
  await page.getByRole("combobox",{name:"Datos",exact:true}).selectOption("operativo");
  await expect(page.getByRole("cell",{name:"Operativo vigente 05001"})).toBeVisible();
  const received=page.waitForResponse("**/priorities?department=05&year=2021");
  await old.respond(priorities("Histórico obsoleto"));
  await (await received).finished();
  await expect(page.getByRole("cell",{name:"Operativo vigente 05001"})).toBeVisible();
  await expect(page.getByRole("cell",{name:/Histórico obsoleto/})).toHaveCount(0);
});
