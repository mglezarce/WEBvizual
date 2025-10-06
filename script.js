// Datos de ejemplo (puedes mover a data.json si prefieres)
const dataset = [
  { year: 2016, Residential: 32, Industrial: 28, Transport: 20, Services: 12, Agriculture: 8 },
  { year: 2017, Residential: 31, Industrial: 27, Transport: 22, Services: 13, Agriculture: 7 },
  { year: 2018, Residential: 30, Industrial: 26, Transport: 24, Services: 13, Agriculture: 7 },
  { year: 2019, Residential: 29, Industrial: 25, Transport: 26, Services: 13, Agriculture: 7 },
  { year: 2020, Residential: 34, Industrial: 24, Transport: 22, Services: 12, Agriculture: 8 },
  { year: 2021, Residential: 33, Industrial: 23, Transport: 24, Services: 12, Agriculture: 8 },
  { year: 2022, Residential: 32, Industrial: 22, Transport: 26, Services: 12, Agriculture: 8 }
];

const sectors = ["Residential","Industrial","Transport","Services","Agriculture"];
const colors = [
  'rgba(37,99,235,0.9)',
  'rgba(16,185,129,0.9)',
  'rgba(234,88,12,0.9)',
  'rgba(168,85,247,0.9)',
  'rgba(244,63,94,0.9)'
];

const yearSelect = document.getElementById('year-select');
const chartTypeSelect = document.getElementById('chart-type');
const details = document.getElementById('details');
const legendList = document.getElementById('legend-list');
const downloadBtn = document.getElementById('download-csv');

let currentYear = dataset[dataset.length - 1].year;
let currentChartType = 'bar';
let energyChart = null;

// populate year select
function initYearOptions(){
  dataset.forEach(d=>{
    const opt = document.createElement('option');
    opt.value = d.year;
    opt.textContent = d.year;
    yearSelect.appendChild(opt);
  });
  yearSelect.value = currentYear;
}

function getDataForYear(year){
  const row = dataset.find(r=>r.year === Number(year));
  return sectors.map(s => row[s]);
}

function buildLegend(){
  legendList.innerHTML = '';
  sectors.forEach((s,i)=>{
    const li = document.createElement('li');
    li.tabIndex = 0;
    li.setAttribute('role','button');
    li.setAttribute('aria-pressed','false');
    li.dataset.sector = s;
    li.textContent = s;
    // small color box
    li.style.borderLeft = `8px solid ${colors[i]}`;
    li.addEventListener('click', ()=> highlightSector(s));
    li.addEventListener('keydown', (e)=> { if(e.key === 'Enter' || e.key === ' ') highlightSector(s); });
    legendList.appendChild(li);
  });
}

function highlightSector(sector){
  const idx = sectors.indexOf(sector);
  // toggle pressed state
  const items = Array.from(legendList.children);
  items.forEach((li,i)=>{
    const pressed = li.getAttribute('aria-pressed') === 'true';
    if(i === idx){
      li.setAttribute('aria-pressed', (!pressed).toString());
    } else {
      li.setAttribute('aria-pressed','false');
    }
  });

  // update dataset visibility in chart
  if(energyChart){
    energyChart.data.datasets.forEach((ds,i)=>{
      if(ds.label === sector){
        ds.hidden = !ds.hidden;
      } else {
        // leave others as-is
      }
    });
    energyChart.update();
  }
}

// create Chart.js chart
function createChart(type){
  const ctx = document.getElementById('energyChart').getContext('2d');

  // if exists, destroy
  if(energyChart) energyChart.destroy();

  const data = getDataForYear(currentYear);
  // For 'bar' and 'line' we create datasets per sector (so they can be toggled).
  if(type === 'pie'){
    energyChart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: sectors,
        datasets: [{
          data,
          backgroundColor: colors,
          borderColor: '#fff',
          borderWidth: 1
        }]
      },
      options: {
        responsive:true,
        plugins:{
          tooltip:{enabled:true},
          legend:{display:false}
        }
      }
    });
  } else {
    const datasets = sectors.map((s,i)=>({
      label: s,
      data: type === 'bar' ? [data[i]] : [data[i]],
      backgroundColor: colors[i],
      borderColor: colors[i],
      borderWidth: 1,
      fill: false
    }));
    // For bar/line we set labels to sectors so x-axis shows sector names
    energyChart = new Chart(ctx, {
      type: type,
      data: {
        labels: sectors,
        datasets: datasets
      },
      options: {
        responsive:true,
        indexAxis: (type === 'bar' ? 'x' : undefined),
        scales: {
          y: {
            beginAtZero:true,
            title:{ display:true, text:'Porcentaje (%)' },
            ticks: { callback: value => value + '%' }
          }
        },
        plugins:{
          tooltip:{
            callbacks:{
              label: function(context){
                const val = context.raw;
                return `${context.dataset.label}: ${val}%`;
              }
            }
          },
          legend: { display:false }
        },
        onClick: (evt, elements) => {
          if(elements.length){
            const el = elements[0];
            const label = energyChart.data.datasets[el.datasetIndex].label || energyChart.data.labels[el.index];
            showDetails(label, currentYear);
          }
        }
      }
    });
  }
}

// show textual details for screen readers
function showDetails(sector, year){
  const row = dataset.find(r => r.year === Number(year));
  const value = row[sector];
  details.textContent = `En ${year}, el sector ${sector} representó ${value}% del consumo total.`;
}

// CSV download
function downloadCSV(){
  const headers = ['year', ...sectors];
  const rows = dataset.map(r => [r.year, ...sectors.map(s=>r[s])]);
  const csv = [headers.join(','), ...rows.map(r=>r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'consumo_energetico.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// event handlers
yearSelect.addEventListener('change', (e)=>{
  currentYear = Number(e.target.value);
  createChart(currentChartType);
  details.textContent = `Año: ${currentYear}. Selecciona un sector para ver detalles.`;
});

chartTypeSelect.addEventListener('change', (e)=>{
  currentChartType = e.target.value;
  createChart(currentChartType);
});

downloadBtn.addEventListener('click', downloadCSV);

// keyboard accessibility: allow keyboard to focus canvas and use arrow keys to cycle years
document.getElementById('energyChart').tabIndex = 0;
document.getElementById('energyChart').addEventListener('keydown', (e)=>{
  const idx = dataset.findIndex(d=>d.year === currentYear);
  if(e.key === 'ArrowLeft'){
    const prev = Math.max(0, idx - 1);
    yearSelect.value = dataset[prev].year;
    yearSelect.dispatchEvent(new Event('change'));
  } else if(e.key === 'ArrowRight'){
    const next = Math.min(dataset.length -1, idx + 1);
    yearSelect.value = dataset[next].year;
    yearSelect.dispatchEvent(new Event('change'));
  }
});

// init
initYearOptions();
buildLegend();
createChart(currentChartType);
details.textContent = `Año: ${currentYear}. Selecciona un sector para ver detalles.`;
