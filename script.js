// --- CONFIGURACIÓN ---
const ORDEN_JERARQUICO = {
    "Comandante General": 1, "Comandante Mayor": 2, "Comandante Principal": 3, 
    "Comandante": 4, "Segundo Comandante": 5, "Primer Alférez": 6, 
    "Alférez": 7, "Subalférez": 8,
    "Suboficial Mayor": 9, "Suboficial Principal": 10, "Sargento Ayudante": 11, 
    "Sargento Primero": 12, "Sargento": 13, "Cabo Primero": 14, 
    "Cabo": 15, "Gendarme": 16, "Gendarme II": 17
};

const BAREMOS = {
    carrera: { 
        M: { 1: {max:850, min:1310}, 2: {max:970, min:1430}, 3: {max:1090, min:1550}, 4: {max:1210, min:1670} },
        F: { 1: {max:970, min:1420}, 2: {max:1090, min:1540}, 3: {max:1210, min:1660}, 4: {max:1330, min:1780} }
    },
    plancha: { 
        1: {max:85, min:40}, 2: {max:75, min:30}, 3: {max:60, min:20}, 4: {max:50, min:15}
    },
    flexiones: { 
        M: { 1: {max:34, min:20}, 2: {max:30, min:16}, 3: {max:26, min:12}, 4: {max:22, min:8} },
        F: { 1: {max:23, min:14}, 2: {max:19, min:10}, 3: {max:15, min:6}, 4: {max:11, min:2} }
    },
    pliometria: { 
        1: {max:45, min:20}, 2: {max:35, min:10}, 3: {max:25, min:5}, 4: {max:15, min:5}
    }
};

let listaEvaluados = [];
let chartEstado = null;
let chartIMC = null;
let indexToDelete = -1;

document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('jerarquia');
    for (let grado in ORDEN_JERARQUICO) {
        let opt = document.createElement('option');
        opt.value = grado; opt.innerText = grado;
        select.appendChild(opt);
    }
});

// --- UTILIDADES ---
function mostrarAlerta(mensaje, iconClass = "fas fa-exclamation-triangle") {
    document.getElementById('alertMessage').innerText = mensaje;
    document.getElementById('alertIcon').className = "alert-icon " + iconClass;
    document.getElementById('modalAlert').style.display = "block";
}
function cerrarAlert() { document.getElementById('modalAlert').style.display = "none"; }

function mostrarToast() {
    var x = document.getElementById("toastNotification");
    x.className = "toast show";
    setTimeout(function(){ x.className = x.className.replace("show", ""); }, 1000); // 1 Segundo
}

function confirmarEliminarFila(index) {
    indexToDelete = index;
    document.getElementById('modalConfirmTitle').innerText = "¿Eliminar Registro?";
    document.getElementById('modalConfirmText').innerText = "Se eliminará este efectivo de la lista.";
    document.getElementById('modalConfirm').style.display = "block";
}

function confirmarBorradoTotal() {
    if(listaEvaluados.length === 0) { mostrarAlerta("La lista ya está vacía."); return; }
    indexToDelete = -1;
    document.getElementById('modalConfirmTitle').innerText = "¿Borrar Todo?";
    document.getElementById('modalConfirmText').innerText = "Se borrará toda la lista cargada. Esta acción es irreversible.";
    document.getElementById('modalConfirm').style.display = "block";
}

function ejecutarBorrado() {
    if (indexToDelete === -1) {
        listaEvaluados = [];
        mostrarAlerta("Lista borrada correctamente.", "fas fa-trash-alt");
    } else {
        listaEvaluados.splice(indexToDelete, 1);
    }
    renderizarTabla();
    cerrarModal('modalConfirm');
}

function formatearNombre(input) {
    let palabras = input.value.toLowerCase().split(' ');
    for (let i = 0; i < palabras.length; i++) {
        palabras[i] = palabras[i].charAt(0).toUpperCase() + palabras[i].slice(1);
    }
    input.value = palabras.join(' ');
}

function parsearTiempo(inputStr) {
    if (!inputStr) return 0;
    let limpio = inputStr.toString().replace(/[:.]/g, "'").replace(/\s/g, "").replace(/''/g, "");
    let partes = limpio.split("'");
    let min = parseInt(partes[0]) || 0;
    let seg = parseInt(partes[1]) || 0;
    return (min * 60) + seg;
}

function formatearSegundos(totalSeg) {
    const m = Math.floor(totalSeg / 60);
    const s = totalSeg % 60;
    return `${m}'${s < 10 ? '0' : ''}${s}''`;
}

function obtenerCategoria(edad) {
    if (edad <= 30) return 1;
    if (edad <= 40) return 2;
    if (edad <= 50) return 3;
    return 4;
}

function actualizarCategoriaVisual() {
    const edad = document.getElementById('edad').value;
    const div = document.getElementById('catVisual');
    if(edad >= 18) div.innerText = "CAT " + obtenerCategoria(edad);
    else div.innerText = "--";
}

function calcularPuntaje(valor, umbrales, esCarrera) {
    if(esCarrera) {
        if(valor > umbrales.min) return 0; 
        if(valor <= umbrales.max) return 100;
        let rango = umbrales.min - umbrales.max;
        let diff = umbrales.min - valor;
        return Math.round(40 + (diff/rango)*60);
    } else {
        if(valor < umbrales.min) return 0;
        if(valor >= umbrales.max) return 100;
        let rango = umbrales.max - umbrales.min;
        let diff = valor - umbrales.min;
        return Math.round(40 + (diff/rango)*60);
    }
}

// --- LOGICA PRINCIPAL ---
function agregarALista() {
    const nombre = document.getElementById('nombre').value;
    const jerarquia = document.getElementById('jerarquia').value;
    const edad = parseInt(document.getElementById('edad').value);
    const sexo = document.getElementById('sexo').value;
    const unidad = document.getElementById('unidad').value;
    const peso = parseFloat(document.getElementById('peso').value);
    const talla = parseFloat(document.getElementById('talla').value);
    const exigencia = parseInt(document.getElementById('tipoExigencia').value);
    const situacion = document.getElementById('situacion').value;

    if(!nombre || !jerarquia || !edad) {
        mostrarAlerta("Datos obligatorios: Jerarquía, Nombre y Edad."); return;
    }
    if(edad < 18) { mostrarAlerta("Edad mínima: 18 años."); return; }

    const cat = obtenerCategoria(edad);
    
    let imcText = "-";
    let imcCat = "Sin Datos";
    if (peso && talla && talla > 0) {
        let metros = talla / 100;
        let imcVal = peso / (metros * metros);
        if (imcVal < 18.5) imcCat = "Bajo Peso";
        else if (imcVal < 24.9) imcCat = "Normal";
        else if (imcVal < 29.9) imcCat = "Sobrepeso";
        else if (imcVal < 34.9) imcCat = "Obesidad I";
        else if (imcVal < 39.9) imcCat = "Obesidad II";
        else imcCat = "Obesidad III";
        
        let imcFormatted = imcVal.toFixed(2).padStart(5, '0');
        imcText = `${imcFormatted} (${imcCat})`;
    }

    let evaluado = {
        id: Date.now(),
        grado: jerarquia,
        ordenJerarquico: ORDEN_JERARQUICO[jerarquia] || 99,
        nombre: nombre,
        edad: edad,
        sexo: sexo,
        unidad: unidad || "-",
        peso: peso || "",
        talla: talla || "",
        imcFull: imcText,
        imcCategory: imcCat,
        categoria: cat,
        situacion: situacion,
        raw: { carrera: "", plancha: "", flex: "", plio: "", exigencia: exigencia },
        carrera: { val: "-", pts: "-" },
        plancha: { val: "-", pts: "-" },
        flex: { val: "-", pts: "-" },
        plio: { val: "-", pts: "-" },
        totalPts: "-",
        promedio: "-",
        apto: false
    };

    if (situacion === "Actividad") {
        const tCarreraRaw = document.getElementById('runInput').value;
        const tPlanchaRaw = document.getElementById('plankInput').value;
        const repsFlex = document.getElementById('pushups').value;
        const repsPlio = document.getElementById('plyo').value;

        if(!tCarreraRaw || !tPlanchaRaw || !repsFlex || !repsPlio) {
            mostrarAlerta("En 'Actividad' debe cargar las 4 pruebas físicas."); return;
        }

        const segCarrera = parsearTiempo(tCarreraRaw);
        const segPlancha = parsearTiempo(tPlanchaRaw);
        const intFlex = parseInt(repsFlex);
        const intPlio = parseInt(repsPlio);

        const pCarrera = calcularPuntaje(segCarrera, BAREMOS.carrera[sexo][cat], true);
        const pPlancha = calcularPuntaje(segPlancha, BAREMOS.plancha[cat], false);
        const pFlex = calcularPuntaje(intFlex, BAREMOS.flexiones[sexo][cat], false);
        const pPlio = calcularPuntaje(intPlio, BAREMOS.pliometria[cat], false);

        const totalPuntos = pCarrera + pPlancha + pFlex + pPlio;
        const promedio = Math.round(totalPuntos / 4);
        const apto = (pCarrera >= exigencia && pPlancha >= exigencia && pFlex >= exigencia && pPlio >= exigencia);

        evaluado.raw = { carrera: tCarreraRaw, plancha: tPlanchaRaw, flex: intFlex, plio: intPlio, exigencia: exigencia };
        evaluado.carrera = { val: formatearSegundos(segCarrera), pts: pCarrera };
        evaluado.plancha = { val: formatearSegundos(segPlancha), pts: pPlancha };
        evaluado.flex = { val: intFlex, pts: pFlex };
        evaluado.plio = { val: intPlio, pts: pPlio };
        evaluado.totalPts = totalPuntos;
        evaluado.promedio = promedio;
        evaluado.apto = apto;
    }

    listaEvaluados.push(evaluado);
    renderizarTabla();
    limpiarSoloCampos();
    mostrarToast(); 
}

function renderizarTabla() {
    const tbody = document.getElementById('listaBody');
    const contador = document.getElementById('totalContador');
    const filtro = document.getElementById('buscador').value.toLowerCase();
    
    tbody.innerHTML = '';
    
    const listaFiltrada = listaEvaluados.filter(item => {
        let resTexto = (item.situacion === "Actividad") ? (item.apto ? 'apto' : 'no apto') : item.situacion.toLowerCase();
        
        const datosFila = [
            item.grado,
            item.nombre,
            item.edad,
            item.categoria,
            item.unidad,
            item.peso,
            item.talla,
            item.imcFull,
            item.situacion,
            resTexto
        ].join(" ").toLowerCase();

        return datosFila.includes(filtro);
    });

    contador.innerText = listaFiltrada.length;

    listaFiltrada.forEach((item, index) => {
        const realIndex = listaEvaluados.indexOf(item);
        const row = document.createElement('tr');
        
        let claseEstado = "status-neutral";
        let textoEstado = item.situacion.toUpperCase();
        let planchaClass = "", flexClass = "", plioClass = "", carreraClass = "";

        if(item.situacion === "Actividad") {
            claseEstado = item.apto ? 'status-apto' : 'status-no-apto';
            textoEstado = item.apto ? 'APTO' : 'NO APTO';
            
            const req = item.raw.exigencia;
            planchaClass = (item.plancha.pts >= req) ? 'text-success' : 'text-danger';
            flexClass = (item.flex.pts >= req) ? 'text-success' : 'text-danger';
            plioClass = (item.plio.pts >= req) ? 'text-success' : 'text-danger';
            carreraClass = (item.carrera.pts >= req) ? 'text-success' : 'text-danger';
        }

        row.innerHTML = `
            <td>${index + 1}</td>
            <td style="text-align:left">${item.grado}</td>
            <td style="text-align:left">${item.nombre}</td>
            <td>${item.edad}</td>
            <td>${item.categoria}</td>
            <td style="text-align:left;">${item.unidad}</td>
            <td>${item.peso || "-"}</td>
            <td>${item.talla || "-"}</td>
            <td style="text-align:left;">${item.imcFull}</td>
            <td>${item.plancha.val}</td> <td class="${planchaClass}">${item.plancha.pts}</td>
            <td>${item.flex.val}</td> <td class="${flexClass}">${item.flex.pts}</td>
            <td>${item.plio.val}</td> <td class="${plioClass}">${item.plio.pts}</td>
            <td>${item.carrera.val}</td> <td class="${carreraClass}">${item.carrera.pts}</td>
            <td style="background:#f8f9fa; font-weight:bold; color:#004d25;">${item.totalPts}</td>
            <td style="background:#e9ecef; font-weight:bold;">${item.promedio}</td>
            <td class="${claseEstado}">${textoEstado}</td>
            <td>
                <div class="action-buttons-container">
                    <button class="btn-action btn-edit" onclick="editarFila(${realIndex})" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="btn-action btn-delete" onclick="confirmarEliminarFila(${realIndex})" title="Eliminar"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function editarFila(index) {
    const item = listaEvaluados[index];
    document.getElementById('jerarquia').value = item.grado;
    document.getElementById('nombre').value = item.nombre;
    document.getElementById('edad').value = item.edad;
    document.getElementById('sexo').value = item.sexo;
    document.getElementById('unidad').value = item.unidad !== "-" ? item.unidad : "";
    document.getElementById('peso').value = item.peso;
    document.getElementById('talla').value = item.talla;
    document.getElementById('situacion').value = item.situacion;
    document.getElementById('tipoExigencia').value = item.raw.exigencia;
    if(item.situacion === "Actividad") {
        document.getElementById('runInput').value = item.raw.carrera;
        document.getElementById('plankInput').value = item.raw.plancha;
        document.getElementById('pushups').value = item.raw.flex;
        document.getElementById('plyo').value = item.raw.plio;
    }
    actualizarCategoriaVisual();
    listaEvaluados.splice(index, 1);
    renderizarTabla();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limpiarSoloCampos() {
    document.getElementById('runInput').value = ''; document.getElementById('plankInput').value = '';
    document.getElementById('pushups').value = ''; document.getElementById('plyo').value = '';
    document.getElementById('nombre').value = ''; document.getElementById('edad').value = '';
    document.getElementById('unidad').value = ''; document.getElementById('peso').value = ''; document.getElementById('talla').value = '';
    document.getElementById('catVisual').innerText = '--'; document.getElementById('situacion').value = 'Actividad';
}

function verEstadisticas() {
    const inputFuerza = document.getElementById('fuerzaEfectiva');
    const totalFuerza = parseInt(inputFuerza.value);
    if(!totalFuerza || totalFuerza <= 0) { mostrarAlerta("Ingrese la Fuerza Efectiva."); return; }
    const evaluados = listaEvaluados.length;
    let noEvaluados = totalFuerza - evaluados;
    if(noEvaluados < 0) noEvaluados = 0;
    
    const imcCounts = { "Bajo Peso": 0, "Normal": 0, "Sobrepeso": 0, "Obesidad I": 0, "Obesidad II": 0, "Obesidad III": 0 };
    listaEvaluados.forEach(e => { if(e.imcCategory && imcCounts.hasOwnProperty(e.imcCategory)) imcCounts[e.imcCategory]++; });

    document.getElementById('modalGrafico').style.display = 'block';
    
    const ctx1 = document.getElementById('graficoEstado').getContext('2d');
    if(chartEstado) chartEstado.destroy();
    chartEstado = new Chart(ctx1, {
        type: 'pie',
        data: {
            labels: [`Evaluados (${evaluados})`, `Pendientes (${noEvaluados})`],
            datasets: [{ data: [evaluados, noEvaluados], backgroundColor: ['#28a745', '#dc3545'], borderWidth: 1 }]
        },
        options: { plugins: { legend: {position:'bottom'} }, responsive: true, maintainAspectRatio: false }
    });

    const ctx2 = document.getElementById('graficoIMC').getContext('2d');
    if(chartIMC) chartIMC.destroy();
    chartIMC = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: Object.keys(imcCounts),
            datasets: [{
                label: 'Personal',
                data: Object.values(imcCounts),
                backgroundColor: ['#17a2b8', '#28a745', '#ffc107', '#fd7e14', '#dc3545', '#6c757d'],
                borderWidth: 1
            }]
        },
        options: { plugins: { legend: {display: false} }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, responsive: true, maintainAspectRatio: false }
    });
    document.getElementById('statsInfo').innerHTML = `<strong>Total Efectivos:</strong> ${totalFuerza}`;
}

function descargarGrafico(canvasId, nombreArchivo) {
    const canvas = document.getElementById(canvasId);
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width; tempCanvas.height = canvas.height;
    const ctx = tempCanvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    ctx.drawImage(canvas, 0, 0);
    const link = document.createElement('a');
    link.download = `${nombreArchivo}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
}

function descargarGraficosCombinados() {
    const c1 = document.getElementById('graficoEstado');
    const c2 = document.getElementById('graficoIMC');
    const gap = 20;
    const width = c1.width + c2.width + gap;
    const height = Math.max(c1.height, c2.height) + 50;
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width; tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#004d25'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Estadísticas de Evaluación Física GNA', width/2, 30);
    ctx.drawImage(c1, 0, 50); ctx.drawImage(c2, c1.width + gap, 50);
    const link = document.createElement('a');
    link.download = 'estadisticas_combinadas.png';
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
}

// --- IMPORTAR/EXPORTAR EXCEL ---
function normalizarKey(key) { return key.toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }
function buscarValor(fila, posiblesKeys) {
    for (const key of Object.keys(fila)) {
        const normKey = normalizarKey(key);
        for (const posible of posiblesKeys) if (normKey === posible) return fila[key];
    }
    return undefined;
}

function importarExcel(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
        
        let agregados = 0;
        jsonData.forEach(fila => {
            const nombre = buscarValor(fila, ["nombre", "apellido y nombre", "apenom", "personal"]);
            const grado = buscarValor(fila, ["grado", "jerarquia"]);
            const edad = buscarValor(fila, ["edad"]);
            if(nombre && grado && edad) {
                document.getElementById('jerarquia').innerHTML += `<option value="${grado}">${grado}</option>`;
                document.getElementById('jerarquia').value = grado;
                document.getElementById('nombre').value = nombre; 
                document.getElementById('edad').value = edad;
                const sexoRaw = buscarValor(fila, ["sexo", "genero"]) || "M";
                document.getElementById('sexo').value = (sexoRaw.toString().toUpperCase().startsWith('F')) ? 'F' : 'M';
                document.getElementById('unidad').value = buscarValor(fila, ["unidad", "origen"]) || "-";
                document.getElementById('peso').value = parseFloat(buscarValor(fila, ["peso", "kg"]) || 0) || "";
                document.getElementById('talla').value = parseFloat(buscarValor(fila, ["talla", "cm"]) || 0) || "";
                const situacionRaw = buscarValor(fila, ["situacion", "estado"]) || "Actividad";
                const selectSit = document.getElementById('situacion');
                let situacion = "Actividad";
                for(let opt of selectSit.options) { if(opt.value.toUpperCase()===situacionRaw.toString().toUpperCase()){ situacion = opt.value; break; } }
                document.getElementById('situacion').value = situacion;
                document.getElementById('tipoExigencia').value = 40;
                document.getElementById('runInput').value = buscarValor(fila, ["raw_carrera", "carrera_raw", "carrera"]) || "";
                document.getElementById('plankInput').value = buscarValor(fila, ["raw_plancha", "plancha_raw", "plancha"]) || "";
                document.getElementById('pushups').value = buscarValor(fila, ["raw_flexiones", "flex_raw", "flexiones"]) || "";
                document.getElementById('plyo').value = buscarValor(fila, ["raw_pliometria", "plio_raw", "pliometria"]) || "";
                agregarALista(); 
                agregados++;
            }
        });
        if(agregados>0) mostrarAlerta(`Importados: ${agregados}`, "fas fa-check");
        else mostrarAlerta("Error de formato.", "fas fa-times");
        input.value = "";
    };
    reader.readAsArrayBuffer(file);
}

function exportarExcel() {
    if(listaEvaluados.length === 0) { mostrarAlerta("Lista vacía"); return; }
    const datosExport = listaEvaluados.map((e, i) => ({
        "Nro Ord": i + 1, "Grado": e.grado, "Apellido y Nombre": e.nombre, "Edad": e.edad, "Cat": e.categoria, "Sexo": e.sexo,
        "Unidad": e.unidad, "Situacion": e.situacion, "Peso": e.peso, "Talla": e.talla, "IMC": e.imcFull,
        "Carrera (Pts)": e.carrera.pts, "Plancha (Pts)": e.plancha.pts, "Flexiones (Pts)": e.flex.pts, "Pliometria (Pts)": e.plio.pts,
        "Total Puntos": e.totalPts, "Promedio": e.promedio, "Resultado": (e.situacion==="Actividad") ? (e.apto?'APTO':'NO APTO') : e.situacion.toUpperCase(),
        "Raw_Carrera": e.raw.carrera, "Raw_Plancha": e.raw.plancha, "Raw_Flexiones": e.raw.flex, "Raw_Pliometria": e.raw.plio
    }));
    const ws = XLSX.utils.json_to_sheet(datosExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Evaluacion");
    XLSX.writeFile(wb, `GNA_Eval_${new Date().toLocaleDateString().replace(/\//g,'-')}.xlsx`);
}

function filtrarLista() { renderizarTabla(); }
function ordenarLista() { listaEvaluados.sort((a,b)=>(a.categoria!==b.categoria)?a.categoria-b.categoria:a.ordenJerarquico-b.ordenJerarquico); renderizarTabla(); }
function cerrarModal(id) { document.getElementById(id).style.display = "none"; }
window.onclick = function(e) { if(e.target.classList.contains('modal')) e.target.style.display="none"; }

function abrirModalTabla(prueba) {
    const exigencia = parseInt(document.getElementById('tipoExigencia').value);
    const modal = document.getElementById('modalTablas');
    const thead = document.getElementById('tablaHeadRef');
    const tbody = document.getElementById('tablaBodyRef');
    const titulo = document.getElementById('tituloTabla');
    
    tbody.innerHTML = ''; thead.innerHTML = '';
    const show70 = (exigencia === 70);
    const col70Class = show70 ? "col-highlight" : "";

    let headHTML = ``;
    if (prueba === 'carrera' || prueba === 'flexiones') {
        headHTML = `<tr><th rowspan="2">Cat</th><th rowspan="2">Edad</th><th colspan="${show70?3:2}">Masculino</th><th colspan="${show70?3:2}">Femenino</th></tr>
        <tr><th>100 Pts</th>${show70?`<th class="${col70Class}">70 Pts</th>`:''}<th>40 Pts</th><th>100 Pts</th>${show70?`<th class="${col70Class}">70 Pts</th>`:''}<th>40 Pts</th></tr>`;
    } else {
        headHTML = `<tr><th>Cat</th><th>Edad</th><th>Sobresaliente (100)</th>${show70?`<th class="${col70Class}">Requerido (70)</th>`:''}<th>Aprobó (40)</th></tr>`;
    }
    thead.innerHTML = headHTML;

    for (let cat = 1; cat <= 4; cat++) {
        let edadText = (cat===1)?"Hasta 30":(cat===2)?"31 - 40":(cat===3)?"41 - 50":"51+";
        let row = `<tr><td>${cat}</td><td>${edadText}</td>`;
        if (prueba === 'carrera') {
            titulo.innerText = "Referencia: Carrera Aeróbica (3km)";
            const mM = BAREMOS.carrera.M[cat]; const mF = BAREMOS.carrera.F[cat];
            row += `<td>${formatearSegundos(mM.max)}</td>${show70?`<td class="${col70Class}">${formatearSegundos((mM.max+mM.min)/2)}</td>`:''}<td>${formatearSegundos(mM.min)}</td>`;
            row += `<td>${formatearSegundos(mF.max)}</td>${show70?`<td class="${col70Class}">${formatearSegundos((mF.max+mF.min)/2)}</td>`:''}<td>${formatearSegundos(mF.min)}</td>`;
        } else if (prueba === 'flexiones') {
            titulo.innerText = "Referencia: Flexiones de Brazos";
            const mM = BAREMOS.flexiones.M[cat]; const mF = BAREMOS.flexiones.F[cat];
            row += `<td>${mM.max}</td>${show70?`<td class="${col70Class}">${Math.ceil((mM.max+mM.min)/2)}</td>`:''}<td>${mM.min}</td>`;
            row += `<td>${mF.max}</td>${show70?`<td class="${col70Class}">${Math.ceil((mF.max+mF.min)/2)}</td>`:''}<td>${mF.min}</td>`;
        } else if (prueba === 'plancha') {
            titulo.innerText = "Referencia: Plancha Isométrica";
            const m = BAREMOS.plancha[cat];
            row += `<td>${formatearSegundos(m.max)}</td>${show70?`<td class="${col70Class}">${formatearSegundos((m.max+m.min)/2)}</td>`:''}<td>${formatearSegundos(m.min)}</td>`;
        } else if (prueba === 'pliometria') {
            titulo.innerText = "Referencia: Pliometría";
            const m = BAREMOS.pliometria[cat];
            row += `<td>${m.max}</td>${show70?`<td class="${col70Class}">${Math.ceil((m.max+m.min)/2)}</td>`:''}<td>${m.min}</td>`;
        }
        row += `</tr>`;
        tbody.innerHTML += row;
    }
    modal.style.display = "block";
}