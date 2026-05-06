let client;
let alertShown = false;
let isConnected = false;

/* ================= GLOBAL STATE ================= */
let suhuData = [];
let humData = [];
let timeData = [];
let tableData = [];
let ldrStatus = "gelap"; // default

/* ================= CHART (BAR) ================= */
let chart = new Chart(document.getElementById("chart"), {
type: 'bar',
data: {
labels: [],
datasets: [
{label:'Suhu', data:[]},
{label:'Kelembapan', data:[]}
]
},
options:{
animation:true,
responsive:true
}
});

/* ================= NAVIGATION (SPA) ================= */
function showPage(id, el){
document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
document.getElementById(id).classList.add("active");

document.querySelectorAll(".nav-item").forEach(n=>n.classList.remove("active"));
el.classList.add("active");
}

/* ================= CONNECT ================= */
function connectMQTT(){

if(isConnected) return;

let btnText = document.getElementById("connectText");
let loader = document.getElementById("loader");

btnText.innerText = "Trying to connect...";
loader.classList.remove("hidden");

setTimeout(()=>{

client = mqtt.connect("wss://broker.hivemq.com:8884/mqtt");

client.on("connect", ()=>{
isConnected = true;

setStatus(true);
btnText.innerText = "CONNECTED";
loader.classList.add("hidden");

client.subscribe("smk/iot/suhu6");
client.subscribe("smk/iot/kelembapan6");
client.subscribe("smk/iot/mode6");
client.subscribe("smk/iot/control6");
client.subscribe("smk/iot/ldr6"); // 🔥 LDR
});

client.on("message",(topic,msg)=>{

if(!isConnected) return;

msg = msg.toString();

/* ================= SUHU ================= */
if(topic.includes("suhu")){
let suhu = parseFloat(msg);

updateGauge("suhuArc", suhu, 50);
document.getElementById("suhu").innerText = suhu+"°C";

let statusText = document.querySelectorAll(".statusText")[0];
statusText.classList.remove("low","medium","high");

/* STATUS + POPUP */
if(suhu <= 25){
statusText.innerText = "Rendah";
statusText.classList.add("low");
hideAlert();
}
else if(suhu <= 30){
statusText.innerText = "Sedang";
statusText.classList.add("medium");
hideAlert();
}
else{
statusText.innerText = "Tinggi";
statusText.classList.add("high");

if(!alertShown){
showAlert();
alertShown = true;
}
}

/* ===== SIMPAN DATA ===== */
let time = new Date().toLocaleTimeString();

suhuData.push(suhu);
timeData.push(time);

/* LIMIT CHART */
if(suhuData.length > 15){
suhuData.shift();
timeData.shift();
}

/* ===== TABLE ===== */
tableData.unshift({suhu, time});
if(tableData.length > 20) tableData.pop();

renderTable();

/* ===== UPDATE CHART ===== */
updateChart();
}

/* ================= KELEMBAPAN ================= */
if(topic.includes("kelembapan")){
let hum = parseFloat(msg);

updateGauge("humArc", hum, 100);
document.getElementById("hum").innerText = hum+"%";

humData.push(hum);
if(humData.length > 15) humData.shift();

updateChart();
}

/* ================= MODE ================= */
if(topic.includes("mode")){
document.getElementById("modeText").innerText="Mode: "+msg;
}

/* ================= CONTROL ================= */
if(topic.includes("control")){
if(msg === "relay1_on") setSwitch(0,true);
if(msg === "relay1_off") setSwitch(0,false);
if(msg === "relay2_on") setSwitch(1,true);
if(msg === "relay2_off") setSwitch(1,false);
if(msg === "relay3_on") setSwitch(2,true);
if(msg === "relay3_off") setSwitch(2,false);
if(msg === "relay4_on") setSwitch(3,true);
if(msg === "relay4_off") setSwitch(3,false);
}

/* ================= 🔥 LDR ================= */
if(topic.includes("ldr")){
let val = msg.toString().trim();

/* mapping 0/1 ke kondisi */
if(val === "0"){
updateLDR("gelap");
}
else if(val === "1"){
updateLDR("terang");
}
}

updateTime();
});

},1200);
}

/* ================= DISCONNECT ================= */
function disconnectMQTT(){

if(client){
client.end();
}

isConnected = false;

setStatus(false);

document.getElementById("connectText").innerText = "CONNECT";
document.getElementById("loader").classList.add("hidden");
}

/* ================= STATUS ================= */
function setStatus(on){
let status = document.getElementById("statusText");
let badge = document.getElementById("badge");
let wifi = document.getElementById("wifi");

if(on){
status.innerText = "Connected";
badge.innerText = "CONNECTED";
badge.className = "badge on";

/* WIFI ON */
wifi.classList.add("wifi-on");
wifi.classList.remove("wifi-off");

}else{
status.innerText = "Disconnected";
badge.innerText = "OFF";
badge.className = "badge off";

/* WIFI OFF */
wifi.classList.add("wifi-off");
wifi.classList.remove("wifi-on");
}

}

/* ================= RELAY ================= */
function toggleRelay(i,el){

if(!isConnected) return;

let command = "";

if(i === 0) command = el.checked ? "relay1_on" : "relay1_off";
if(i === 1) command = el.checked ? "relay2_on" : "relay2_off";
if(i === 2) command = el.checked ? "relay3_on" : "relay3_off";
if(i === 3) command = el.checked ? "relay4_on" : "relay4_off";

client.publish("smk/iot/control6", command);
}

function setSwitch(index,state){
let switches = document.querySelectorAll(".switch input");
if(switches[index]) switches[index].checked = state;
}

/* ================= MODE ================= */
function setMode(m){
if(!isConnected) return;

client.publish("smk/iot/mode6", m);
}

/* ================= GAUGE ================= */
function updateGauge(id,val,max){
let percent = val/max;
let dash = 283*(1-percent);
document.getElementById(id).style.strokeDashoffset = dash;
}

/* ================= ALERT ================= */
function showAlert(){
let alert = document.getElementById("tempAlert");
alert.classList.add("show");
alert.classList.remove("hide");
}

function hideAlert(){
let alert = document.getElementById("tempAlert");
alert.classList.add("hide");
alert.classList.remove("show");
alertShown = false;
}

function closeAlert(){
hideAlert();
}

/* ================= TIME ================= */
function updateTime(){
let now=new Date();
document.getElementById("time").innerText =
now.toLocaleDateString()+" | "+now.toLocaleTimeString();
}

/* ================= CHART UPDATE ================= */
function updateChart(){
chart.data.labels = timeData;
chart.data.datasets[0].data = suhuData;
chart.data.datasets[1].data = humData;
chart.update();
}

/* ================= TABLE RENDER ================= */
function renderTable(){
let tbody = document.getElementById("tableBody");
tbody.innerHTML = "";

tableData.forEach((d,i)=>{
tbody.innerHTML += `
<tr>
<td>${i+1}</td>
<td>${d.suhu}</td>
<td>${d.time}</td>
</tr>`;
});
}

/* ================= 🔥 LDR FUNCTION ================= */
function updateLDR(value){

if(!value) return;

let card = document.getElementById("ldrCard");
let icon = document.getElementById("ldrIcon");
let text = document.getElementById("ldrText");

/* animasi scale */
card.classList.add("update");

setTimeout(()=>{
card.classList.remove("update");
},200);

/* kondisi */
if(value === "gelap"){
ldrStatus = "gelap";

card.classList.remove("terang");
card.classList.add("gelap");

icon.innerText = "🌙";
text.innerText = "Gelap";
}
else if(value === "terang"){
ldrStatus = "terang";

card.classList.remove("gelap");
card.classList.add("terang");

icon.innerText = "☀️";
text.innerText = "Terang";
}
}