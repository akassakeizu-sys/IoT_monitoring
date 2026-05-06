let client;
let relay = [0,0,0,0];
let isConnected = false; // ✅ FLAG KONEKSI

let chart = new Chart(document.getElementById("chart"), {
type: 'line',
data: {
labels: [],
datasets: [
{label:'Suhu', data:[]},
{label:'Kelembapan', data:[]}
]
}
});

function connectMQTT(){
client = mqtt.connect("wss://broker.hivemq.com:8884/mqtt");

client.on("connect", ()=>{
isConnected = true; // ✅ AKTIFKAN
setStatus(true);

client.subscribe("smk/iot/suhu6");
client.subscribe("smk/iot/kelembapan6");
client.subscribe("smk/iot/mode6");
});

client.on("message",(topic,msg)=>{

if(!isConnected) return; // ✅ BLOK UPDATE SAAT DISCONNECT

msg = msg.toString();

if(topic.includes("suhu")){
updateGauge("suhuArc", msg, 50);
document.getElementById("suhu").innerText = msg+"°C";
addChart(msg,null);
}

if(topic.includes("kelembapan")){
updateGauge("humArc", msg, 100);
document.getElementById("hum").innerText = msg+"%";
addChart(null,msg);
}

if(topic.includes("mode")){
document.getElementById("modeText").innerText="Mode: "+msg;
}

updateTime();
});
}

function disconnectMQTT(){

if(client){
client.end(true); // ✅ FORCE DISCONNECT
}

isConnected = false; // ✅ MATIKAN UPDATE
setStatus(false);

// (opsional) kosongkan tampilan biar lebih realistis
document.getElementById("suhu").innerText = "--";
document.getElementById("hum").innerText = "--";
}

function setStatus(on){
document.getElementById("statusText").innerText = on?"Connected":"Disconnected";
document.getElementById("badge").innerText = on?"CONNECTED":"OFF";
}

function updateGauge(id,val,max){
let percent = val/max;
let dash = 283*(1-percent);
document.getElementById(id).style.strokeDashoffset = dash;
}

function toggleRelay(i,el){
if(!isConnected) return; // ✅ CEGAH KIRIM SAAT OFF

relay[i]=el.checked?1:0;
client.publish("smk/iot/control6", JSON.stringify(relay));
}

function setMode(m){
if(!isConnected) return; // ✅ CEGAH KIRIM SAAT OFF

client.publish("smk/iot/mode6", m);
}

function updateTime(){
let now=new Date();
document.getElementById("time").innerText =
now.toLocaleDateString()+" | "+now.toLocaleTimeString();
}

function addChart(s,h){

if(!isConnected) return; // ✅ STOP CHART

let t=new Date().toLocaleTimeString();

chart.data.labels.push(t);
if(s) chart.data.datasets[0].data.push(s);
if(h) chart.data.datasets[1].data.push(h);

if(chart.data.labels.length>10){
chart.data.labels.shift();
chart.data.datasets.forEach(d=>d.data.shift());
}

chart.update();
}