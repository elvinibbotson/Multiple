'use strict';
// GLOBAL VARIABLES	
var lastSync;
var apps=[];
// solid session & authentication...
const auth=solidClientAuthentication;
const session=auth.getDefaultSession();
// LAUNCH APP MODULE
function launch(module) {
	console.log('launch '+module);
	window.location.href=module+'.html';
}
// TAP SYNC
id('syncButton').addEventListener('click',sync);
// sync
function sync() {
	var data;
	var timestamp;
	console.log('sync...');
	for(var i=0;i<6;i++) apps[i]={}; // initialise apps[]
	apps[0].name='MoneyData';
	apps[1].name='ListsData';
	apps[2].name='LogData';
	apps[3].name='EnergyData';
	apps[4].name='ChargeData';
	apps[5].name='GoData';
	// get timestamps for latest changes to app data
	for(i=0;i<6;i++) {
		console.log('get timestamp for '+apps[i].name);
		data=window.localStorage.getItem(apps[i].name);
		if(!data) {
			timestamp=new Date(0).getMinutes();
			continue;
		}
		else data=JSON.parse(data);
		timestamp=data.timestamp;
		console.log('timestamp: '+timestamp);
		if(timestamp==NaN) timestamp=new Date(timestamp).getMinutes();
		console.log('ie. '+timestamp+' minutes');
		apps[i].timestamp=timestamp;
		if(apps[i].timestamp>lastSync) upload(apps[i].name,data);
	}
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	getLastMods();
}
// SOLID CODE
function login() {
	console.log('SYNC - logging in');
	try {
		auth.login({
    		oidcIssuer:"https://privatedatapod.com",
    		redirectUrl:window.location.href,
    		clientName:"Multiple"
    	});
	}
	catch(error) {console.error(error.message);}
}
auth.handleIncomingRedirect({restorePreviousSession:true}).then(function(){
	if(session.info.isLoggedIn) {
		console.log('logged in as '+session.info.webId);
		message('LOGGED IN');
		// sync();
	}
});
async function getLastMods() {
	var response;
	var lastMod;
	for(var i=0;i<6;i++) {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+apps[i].name+'.json', {method: 'GET'});
		console.log('response: '+response.ok);
		if(response.ok) {
			lastMod=response.headers.get('Last-Modified');
			console.log(apps[i].name+' last modified: '+lastMod);
			lastMod=new Date(lastMod).getMinutes();
			console.log('ie. '+lastMod+' minutes');
			apps[i].lastMod=lastMod;			
			if(lastMod>lastSync) download(apps[i].name);
			// else if(apps[i].timestamp>lastSync) upload(apps[i].name);
		}
	}
	window.localStorage.setItem('lastSync',new Date().getMinutes());
}
async function download(name) {
	console.log('download '+name);
	var data;
	var json={};
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+name+'.json',{method: 'GET',});
	console.log('response: '+response.ok);
	if(response.ok) {
		data=await response.json();
		json.timestamp=new Date();
		if(name=='ListsData') json.items=data.items;
		else json.logs=data.logs;
		if(name=='ChargeData') json.charges=data.charges;
		window.localStorage.setItem(name,JSON.stringify(json));
		message(name+' downloaded');
		// disconnect();
	}
}
async function upload(name,json) {
	console.log('upload '+name,false);
	var fileName="drive/"+name+".json";
	var data={};
	if(name=='ListsData') data.items=json.items;
	else data.logs=json.logs;
	if(name=='ChargeData') data.charges=json.charges;
	json=JSON.stringify(data);
	try {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive'+name+'.json',{
			method:'PUT',
			headers:{'Content-Type':'application/json'},
			body:json
		});
		if(!response.ok) {
    		throw new Error(`Response status: ${response.status}`);
    	}
    	console.log('data saved, status: '+response.status);
    	message(name+' uploaded');
	}
	catch(error) {console.error(error.message);alert(error.message);}
}
// UTILITIES
function message(text) {
	// console.log(text);
	id('syncMessage').innerText=text;
}
function id(el) {
	// console.log("return element whose id is "+el);
	return document.getElementById(el);
}
// START-UP CODE
id('buttonGroup').style.width=window.screen.width+'px';
id('buttonGroup').style.height=window.screen.width+'px';
id('syncPanel').style.top=((window.screen.height-320)/2)+'px';
id('syncPanel').style.display='block';
lastSync=window.localStorage.getItem('lastSync');
console.log('lastSync: '+lastSync);
lastSync=new Date(lastSync).getMinutes();
console.log('ie. '+lastSync+' minutes');
if(!lastSync) {
	lastSync=new Date(0).getMinutes(); // default to 1970
	window.localStorage.setItem('lastSync',lastSync);
}
window.localStorage.setItem('lastSync',lastSync);
// else if(lastSync==NaN) lastSync=new Date(lastSync).getMinutes();
// console.log('last sync: '+lastSync+' minutes');
var minutes=new Date().getMinutes();
console.log('now: '+minutes+' minutes');
minutes-=lastSync;
var text;
console.log(minutes+' minutes ago');
if(minutes<1) text='just now';
else if(minutes<180) text=minutes+' minutes ago';
else if(minutes<2880) text=Math.floor(minutes/60)+' hours ago';
else text=Math.floor(minutes/1440)+' days ago';
message('last sync '+text);
console.log('go...');
// SERVICE WORKER
if(navigator.serviceWorker.controller) {
	console.log('Active service worker found, no need to register')
}
else { // Register the ServiceWorker
	navigator.serviceWorker.register('sw.js', {
		scope: '/Multiple/'
	}).then(function(reg) {
		console.log('Service worker has been registered for scope:'+ reg.scope);
	});
}
