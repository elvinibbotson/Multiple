'use strict';
// GLOBAL VARIABLES	
var lastSync;
var apps=[];
var data;
// solid session & authentication...
const auth=solidClientAuthentication;
const session=auth.getDefaultSession();

// LAUNCH APP MODULE
function launch(module) {
	window.location.href=module+'.html';
}
// TAP SYNC
id('syncButton').addEventListener('click',function() {
	console.log('sync...');
	// get last sync date
	lastSync=window.localStorage.getItem('lastSync');
	if(!lastSync) {
		lastSync=new Date(0).toString(); // default to 1970
		window.localStorage.setItem('lastSync',lastSync);
	}
	console.log('last sync: '+lastSync);
	// initialise apps[]
	for(var i=0;i<6;i++) apps[i]={};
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
		if(!data) continue;
		data=JSON.parse(data);
		apps[i].timestamp=data.timestamp;
		console.log('timestamp for '+apps[i].name+': '+apps[i].timestamp);
	}
	if(!session.info.isLoggedIn) {login(); return;} // ensure connected
	getLastMods();
});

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
    	// getLastMods();
	}
});

async function getLastMods() {
	var response;
	for(var i=0;i<6;i++) {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/'+apps[i].name+'.json', {method: 'GET'});
		console.log('response: '+response.ok);
		if(response.ok) {
			apps[i].lastMod=response.headers.get('Last-Modified');
			console.log(apps[i].name+' last modified: '+apps[i].lastMod);
		}
	}
}


/*
async function sync() {
	if(!session.info.isLoggedIn) {connect(); return;} // ensure connected
	// latest=window.localStorage.getItem('latest');
	console.log('latest is '+latest);
	message('SYNC - DOWNLOAD?',true);
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/LogData.json',
	{ // ONLY RESTORE DATA FROM POD IF NEWER THAN CURRENT LOCAL DATA
		method: 'GET',
		headers: {'If-Modified-Since':latest}
	});
	console.log('response: '+response.ok);
	if(response.ok) {
		body=await response.json();
		console.log('response - last modified: '+response.lastModified);
		logs=body.logs;
		save();
		message(logs.length+' logs downloaded',false);
		disconnect();
	}
	else { // local data is newer - upload to pod
		message('|no download - UPLOAD',false);
		upload();
	}
	// syncDay=new Date()/86400000;
	// window.localStorage.setItem('syncDay',syncDay);
	load(); // ensure working with latest dataset
}
async function upload() {
  	if(!session.info.isLoggedIn) {connect(); return;} // ensure connected
  	console.log("UPLOAD",false);
	var fileName="drive/LogData.json";
	console.log(logs.length+" logs - upload");
	if(logs.length<1) { // NEW
		message('NO DATA');
		disconnect();
		return;
	}
	var data={'logs': logs};
	var json=JSON.stringify(data);
	try {
		response=await session.fetch('https://elvinibbotson.privatedatapod.com/'+fileName,{
			method:'PUT',
			headers:{'Content-Type':'application/json'},
			body:json
		});
		if(!response.ok) {
    		throw new Error(`Response status: ${response.status}`);
    	}
    	console.log('data saved, status: '+response.status);
    	message(logs.length+' logs uploaded');
    	// syncDay=new Date()/86400000;
		// window.localStorage.setItem('syncDay',syncDay);
		disconnect();
	}
	catch(error) {console.error(error.message);alert(error.message);}
}
async function disconnect() {
	var response=await session.logout({logoutType: 'app'});
	console.log('logout response: ${response.status}');
}
*/
// UTILITIES
function message(text,clear) {
	console.log(text);
	if(clear) id('syncMessage').innerText=text;
	else id('syncMessage').innerText+='\n'+text;
}
function id(el) {
	// console.log("return element whose id is "+el);
	return document.getElementById(el);
}
// START-UP CODE
id('buttonGroup').style.width=window.screen.width+'px';
id('buttonGroup').style.height=window.screen.width+'px';
id('syncDialog').style.display='block';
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
