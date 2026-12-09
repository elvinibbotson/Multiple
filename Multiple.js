'use strict';
// GLOBAL VARIABLES	
var names=['MoneyData','ListsData','LogData','EnergyData','ChargeData','GoData'];
var timestamps=[]; // localStorage timestamps for each dataset
var lastmods=[]; // pod lastModified for each data file
var ups=[]; // numbers of datasets to upload to pod
var downs=[]; // numbers of datasets to download from pod
var count=0; // count datasets checked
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
		if(!data) { // no local dataset
			console.log('no data for '+names[i]);
			timestamps.push(0); // effectively no timestamp
			// downs.push(i); // download from pod
			continue;
		}
		else data=JSON.parse(data);
		timestamp=data.timestamp;
		// TEMPORARY
		if(isNaN(timestamp)) timestamp=minutes(timestamp);  // deal with old data
		//
		// console.log(names[i]+' timestamp: '+timestamp);
		timestamps.push(timestamp);
	}
	for(i=0;i<6;i++) console.log(names[i]+' timestamp: '+timestamps[i]);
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
	var lastmod;
	for(var i=0;i<6;i++) {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+names[i]+'.json', {method: 'GET'});
		console.log('response: '+response.ok);
		if(response.ok) {
			lastmod=response.headers.get('Last-Modified');
			lastmod=minutes(lastmod);
			console.log(names[i]+' last modified: '+lastmod);
			lastmods[i]=lastmod;
		}
		else {
			console.log('no response for '+names[i]);
			lastmods[i]=0; // effectively no lastmod 
		}
		if(lastmods[i]>timestamps[i]) downs.push(i);
		else if(timestamps[i]>lastmods[i]) ups.push(i);
		count++;
		console.log(names[i]+' checked - count is '+count);
	}
	if(count>5) {
		console.log(ups.length+' uploads; '+downs.length+' downloads');
		for(var i in ups) upload(ups[i]);
		for (var j in downs) download(downs[j]);
	}
}
async function download(n) {
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	console.log('download '+names[n]);
	var data;
	var json={};
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+names[n]+'.json',{method: 'GET',});
	console.log('response: '+response.ok);
	if(response.ok) {
		data=await response.json();
		json.timestamp=lastmods[n]; // same as pod file
		if(name=='ListsData') json.items=data.items;
		else if(name=='GoData') json.words=data.words;
		else json.logs=data.logs;
		if(name=='ChargeData') json.charges=data.charges;
		window.localStorage.setItem(name,JSON.stringify(json));
		message(names[n]+' downloaded');
	}
}
async function upload(n) {
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	console.log('upload '+names[n]);
	var data=window.localStorage.getItem(names[n]);
	var fileName="drive/"+names[n]+".json";
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+names[n]+'.json',{
		method:'PUT',
		headers:{'Content-Type':'application/json'},
		body:data
	});
	if(response.ok) message(names[n]+' uploaded');
	else message(names[n]+' upload failed');
}
// UTILITIES
function id(el) {
	// console.log("return element whose id is "+el);
	return document.getElementById(el);
}
function message(text) {
	// console.log(text);
	id('syncMessage').innerText+='\n'+text;
}
function minutes(date) {
	return Math.floor(new Date(date).getTime()/60000);
}
// START-UP CODE
id('buttonGroup').style.width=window.screen.width+'px';
id('buttonGroup').style.height=window.screen.width+'px';
id('syncPanel').style.top=((window.screen.height-320)/2)+'px';
id('syncPanel').style.display='block';
/*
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
*/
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
