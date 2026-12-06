const fields = [
  'km','duree',
  'prix_elec','conso_elec','energie_elec','revision_elec','assurance_elec','aide_elec',
  'prix_therm','conso_therm','energie_therm','revision_therm','assurance_therm','aide_therm'
];

function getValue(id){
  const v = parseFloat(document.getElementById(id).value);
  return isNaN(v) ? 0 : v;
}

function saveData(){
  const data = {};
  fields.forEach(id => data[id] = document.getElementById(id).value);
  localStorage.setItem('carComparator', JSON.stringify(data));
}

function loadData(){
  const data = JSON.parse(localStorage.getItem('carComparator'));
  if(!data) return;
  fields.forEach(id => {
    if(data[id]) document.getElementById(id).value = data[id];
  });
}

function resetData(){
  localStorage.removeItem('carComparator');
  fields.forEach(id => document.getElementById(id).value = '');
  location.reload();
}

function validateInputs(){
  if(fields.some(id => getValue(id) < 0)) return "negative";
  if(getValue('duree') < 1) return "duree";
  return null;
}

function getVehicle(prefix){
  return {
    prix: getValue(`prix_${prefix}`) - getValue(`aide_${prefix}`),
    conso: getValue(`conso_${prefix}`),
    energie: getValue(`energie_${prefix}`),
    revision: getValue(`revision_${prefix}`),
    assurance: getValue(`assurance_${prefix}`)
  };
}

function annualCost(km,v){
  return (km/100)*v.conso*v.energie + v.revision + v.assurance;
}

function compute(duree,km,v){
  let total=v.prix;
  let arr=[];
  for(let i=1;i<=duree;i++){
    total+=annualCost(km,v);
    arr.push(total);
  }
  return arr;
}

function breakEven(e,t){
  for(let i=0;i<e.length;i++){
    if(e[i]<t[i]) return i+1;
  }
  return null;
}

let chart;
function draw(duree,e,t){
  if(typeof Chart==='undefined') return;
  const ctx=document.getElementById('chart');
  if(chart) chart.destroy();

  chart=new Chart(ctx,{
    type:'line',
    data:{
      labels:Array.from({length:duree},(_,i)=>`Année ${i+1}`),
      datasets:[
        {label:'Électrique',data:e,tension:0.4,borderColor:'#4ade80',backgroundColor:'rgba(74,222,128,0.12)',fill:true},
        {label:'Thermique',data:t,tension:0.4,borderColor:'#fb923c',backgroundColor:'rgba(251,146,60,0.12)',fill:true}
      ]
    },
    options:{
      animation:{duration:1200},
      plugins:{legend:{labels:{color:'#cbd5e1'}}},
      scales:{
        x:{ticks:{color:'#94a3b8'},grid:{color:'rgba(148,163,184,0.1)'}},
        y:{ticks:{color:'#94a3b8',callback:v=>new Intl.NumberFormat('fr-FR').format(v)+' €'},grid:{color:'rgba(148,163,184,0.1)'}}
      }
    }
  });
}

function formatEUR(v){
  return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(v);
}

function showResults(e,t,be){
  resultElec.textContent=`Total électrique : ${formatEUR(e.at(-1))}`;
  resultTherm.textContent=`Total thermique : ${formatEUR(t.at(-1))}`;
  rentabiliteEl.textContent=be?`Rentable année ${be}`:"Non rentable";
}

function calculer(){
  const invalid = validateInputs();
  if(invalid){
    errorEl.textContent = invalid === "negative"
      ? "Aucune valeur négative autorisée"
      : "La durée doit être d'au moins 1 an";
    return;
  }

  errorEl.textContent="";

  const km=getValue('km');
  const duree=getValue('duree');

  const e=getVehicle('elec');
  const t=getVehicle('therm');

  const ce=compute(duree,km,e);
  const ct=compute(duree,km,t);

  draw(duree,ce,ct);
  showResults(ce,ct,breakEven(ce,ct));

  saveData();
}

const resultElec = document.getElementById('result_elec');
const resultTherm = document.getElementById('result_therm');
const rentabiliteEl = document.getElementById('rentabilite');
const errorEl = document.getElementById('error');
const btnCalcul = document.getElementById('btnCalcul');
const btnReset = document.getElementById('btnReset');

let debounceTimer;
fields.forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(calculer, 300);
  });
});

btnCalcul.addEventListener('click',calculer);
btnReset.addEventListener('click',resetData);

loadData();
calculer();
