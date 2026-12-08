'use strict';
// GLOBAL VARIABLES	
var lastSync;
var names=['MoneyData','ListsData','LogData','EnergyData','ChargeData','GoData'];
// solid session & authentication...
const auth=solidClientAuthentication;
const session=auth.getDefaultSession();
// LAUNCH APP MODULE
function launch(module) {
	console.log('launch '+module);
	window.location.href=module+'.html';
}
// SYNC
id('syncButton').addEventListener('click',sync);
function sync() {
	var data;
	var timestamp;
	console.log('sync...');
	for(var i=0;i<6;i++) { // get timestamps for latest changes to data
		data=window.localStorage.getItem(names[i]);
		if(!data) {
			console.log('no data for '+names[i]);
			download(names[i]);
			continue;
		}
		else data=JSON.parse(data);
		timestamp=data.timestamp;
		// TEMPORARY
		if(isNaN(timestamp)) timestamp=minutes(timestamp);  // deal with old data
		console.log('ie. '+timestamp+' minutes');
		//
		console.log(names[i]+' timestamp: '+timestamp);
		if(timestamp>lastSync) upload(names[i],data);
	}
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
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	var response;
	var lastMod;
	for(var i=0;i<6;i++) {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+names[i]+'.json', {method: 'GET'});
		console.log('response: '+response.ok);
		if(response.ok) {
			lastMod=response.headers.get('Last-Modified');
			lastMod=minutes(lastMod);
			console.log(names[i]+' last modified: '+lastMod);
			if(lastMod>lastSync) download(names[i]);
		}
		else(console.log('no response for '+names[i]));
	}
	window.localStorage.setItem('lastSync',Math.round(Date.now()/60000));
}
async function download(name) {
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	console.log('download '+name);
	var data;
	var json={};
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+name+'.json',{method: 'GET',});
	console.log('response: '+response.ok);
	if(response.ok) {
		data=await response.json();
		json.timestamp=new Date().getTime()/60000; // minutes since 1970
		if(name=='ListsData') json.items=data.items;
		else if(name=='GoData') json.words=data.words;
		else json.logs=data.logs;
		if(name=='ChargeData') json.charges=data.charges;
		window.localStorage.setItem(name,JSON.stringify(json));
		message(name+' downloaded');
	}
}
async function upload(name,json) {
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	var response;
	console.log('upload '+name);
	var fileName="drive/"+name+".json";
	var data={};
	if(name=='ListsData') data.items=json.items;
	else if(name=='GoData') data.words=json.words;
	else data.logs=json.logs;
	if(name=='ChargeData') data.charges=json.charges;
	json=JSON.stringify(data);
	console.log('upload... '+json);
	try {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive'+name+'.json',{
			method:'PUT',
			headers:{'Content-Type':'application/json'},
			body:json
		});
		if(!response.ok) {
    		throw new Error(`Response status: ${response.status}`);
    	}
    	// console.log('data saved, status: '+response.status);
    	message(name+' uploaded');
	}
	catch(error) {console.error(error.message);}
}
// UTILITIES
function id(el) {
	// console.log("return element whose id is "+el);
	return document.getElementById(el);
}
function message(text) {
	// console.log(text);
	id('syncMessage').innerText=text;
}
function minutes(date) {
	return Math.floor(new Date(date).getTime()/60000);
}
// START-UP CODE
id('buttonGroup').style.width=window.screen.width+'px';
id('buttonGroup').style.height=window.screen.width+'px';
id('syncPanel').style.top=((window.screen.height-320)/2)+'px';
id('syncPanel').style.display='block';
lastSync=window.localStorage.getItem('lastSync');
// console.log('lastSync: '+lastSync);
if(!lastSync) {
	lastSync=0; // default to 1970
	window.localStorage.setItem('lastSync',lastSync);
}
// TEMPORARY
if(isNaN(lastSync)) lastSync=minutes(lastSync); // DEAL WITH OLDER CODE
else lastSync=Math.floor(lastSync);
//
console.log('lastSync: '+lastSync+' (minutes)');
var interval=Math.floor(Date.now()/60000-lastSync);
var text;
console.log(interval+' minutes ago');
if(interval<3) text='just now'; // sync within last 3 minutes...
else if(interval<180) text=interval+' minutes ago'; // ...3 hours...
else if(interval<2880) text=Math.floor(interval/60)+' hours ago'; // ...or last 2 days
else text=Math.floor(interval/1440)+' days ago';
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
