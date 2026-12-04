function id(el) {
	return document.getElementById(el);
}
'use strict';
// GLOBAL VARIABLES
var scr={}; // screen size .w & .h and cursor coordinates .x & .y
var logs=[]; // monthly logs - from database
var charges=[]; // this month's charges
var log=null;
var charge=null;
var chargeData=null;
var logData=null;
var logIndex=null;
var currentLog=null
var currentDialog;
var dragStart={};
var dragX;
var months="JanFebMarAprMayJunJulAugSepOctNovDec";
// var syncDay; // latest sync
var latest; // latest change
var capacity=48; // usable battery capacity (kWh) for Peugeot e-208
// solid session & authentication...
const auth=solidClientAuthentication;
const session=auth.getDefaultSession();
// TAP HEADER
id('headerTitle').addEventListener('click',function() {
	toggleDialog('syncDialog',true);
})
// TAP SYNC
id('buttonSync').addEventListener('click',function() {
	toggleDialog('syncDialog',false);
	connect();
});
// SWIPE RIGHT TO EXIT
id('main').addEventListener('touchstart', function(event) {
    dragStart.x=event.changedTouches[0].clientX;
    dragStart.y=event.changedTouches[0].clientY;
})
id('main').addEventListener('touchend', function(event) {
    var dragX=event.changedTouches[0].clientX-dragStart.x;
    if(dragX>50) { // drag right to decrease depth...
    	console.log('EXIT');
    	window.location.href='index.html';
    }
})
// NEW BUTTON
id('buttonNew').addEventListener('click', function() { // show the log dialog
	console.log("show add jotting dialog with today's date, 1 day duration, blank text field and delete button disabled");
	var d=new Date().toISOString();
	id('logDate').value=d.substr(0,10);
	id('logMiles').value=null;
	id('logStartCharge').value=null;
	id('logEndCharge').value=null;
	log={};
	logIndex=null;
	id("buttonDeleteLog").style.display='none';
	id('buttonAddLog').style.display='block';
	id('buttonSaveLog').style.display='none';
	toggleDialog('logDialog',true);
});
// ADD NEW CHARGE LOG
id('buttonAddLog').addEventListener('click', function() {
	var month=parseInt(id('logDate').value.substr(5,2));
	console.log('thisMonth: '+thisMonth+'; month: '+month+' '+charges.length+' charges');
	if(thisMonth===null) thisMonth=month;
	else if(month!=thisMonth) { // first entry for another month
		thisMonth=month;
		if(charges.length>0) { // make new month log from previous month's charges
			console.log('another month - create new month log');
			log={}; // create new month log from last month's charges
			log.date=charges[0].date.substr(0,8)+'00'; // null day for month logs
			log.miles=parseInt(id('logMiles').value)-charges[0].miles; // total miles for month
			log.percent=0; // tot up percent charge for month
			for(var i in charges) log.percent+=(charges[i].endCharge-charges[i].startCharge);
			console.log('new log: '+log.date+' '+log.miles+' miles '+log.percent+'%');
			logs.push(log);
			charges=[]; // clear charges array
			console.log('month log saved');
			addChargeLog();
		}
		else addChargeLog(); 
	}
	else addChargeLog();
});
function addChargeLog() {
	charge={};
	charge.date=id('logDate').value;
	charge.miles=parseInt(id('logMiles').value);
	charge.startCharge=parseInt(id('logStartCharge').value);
	charge.endCharge=parseInt(id('logEndCharge').value);
	console.log('add charge log: '+charge.date+'; '+charge.miles+'; '+charge.startCharge+'-'+charge.endCharge);
	charges.push(charge); // save to charges[]
	save();
    toggleDialog('logDialog',false);
    populateList();
}
// SAVE CHANGED CHARGE LOG
id('buttonSaveLog').addEventListener('click',function() {
	charge={};
	charge.date=id('logDate').value;
	charge.miles=parseInt(id('logMiles').value);
	charge.startCharge=parseInt(id('logStartCharge').value);
	charge.endCharge=parseInt(id('logEndCharge').value);
	console.log('update charge log '+logIndex+': '+charge.date+'; '+charge.miles+'; '+charge.startCharge+'-'+charge.endCharge);
	charges[logIndex]=charge;
	save();
    toggleDialog('logDialog',false);
    populateList();
})
// DELETE LOG
id('buttonDeleteLog').addEventListener('click', function() {
	console.log('delete charge log '+logIndex);
	charges.splice(logIndex,1);
	save();
	toggleDialog("logDialog", false);
	populateList();
});
/* DISPLAY MESSAGE
function display(message) {
	id('messageDialog').innerHTML=message;
	toggleDialog('messageDialog',true);
}
*/
// CLOSE DIALOG
id('curtain').addEventListener('click',function() {
	toggleDialog(currentDialog,false);
})
// SHOW/HIDE DIALOGS
function  toggleDialog(d, visible) {
	if(currentDialog) id(currentDialog).style.display='none';
	if(visible) currentDialog=d;
	else currentDialog=null;
    console.log('toggle '+d+' - '+visible);
  	id('buttonNew').style.display=(visible)?'none':'block';
  	id(d).style.display=(visible)?'block':'none';
  	id('curtain').style.height=(visible)?'100%':'0';
}
// OPEN SELECTED LOG
function openLog(month) {
	console.log('open log '+logIndex+' month is '+month);
	if(month) {
		console.log('open month log '+logIndex);
		log=logs[logIndex];
		var mon=parseInt(log.date.substr(5,2))-1;
		var html=months.substr(mon*3,3)+" "+log.date.substr(0,4);
		var val=capacity*log.percent/100;
		val=Math.round(val);
		html+=': '+log.miles+' miles using '+val+'kWh ('+log.percent+'% charge)<br>@ ';
		val=log.miles/val;
		val*=10;
		val=Math.round(val);
		val/=10;
		html+=val+' mi/kWh (';
		val=log.miles/log.percent;
		val*=10;
		val=Math.round(val);
		val/=10;
		html+=val+' mi/% charge)';
		message(html);
		toggleDialog('messageDialog',true);
	}
	else {
		console.log("open charge log: "+logIndex);
		log=charges[logIndex];
		toggleDialog('logDialog',true);
		id('logDate').value=log.date;
		id('logMiles').value=log.miles;
		id('logStartCharge').value=log.startCharge;
		id('logEndCharge').value=log.endCharge;
		id('buttonDeleteLog').style.display='block';
		id('buttonDeleteLog').style.color='red';
		id('buttonAddLog').style.display='none';
		id('buttonSaveLog').style.display='block';
	}
}
// POPULATE LOGS LIST
function populateList() {
	console.log("populate log list");
	var total={};
	total.miles=0;
	total.percent=0;
	thisMonth=0;
	logs.sort(function(a,b) {return Date.parse(a.date)-Date.parse(b.date)}); // date order
	console.log("list "+logs.length+" month logs");
	id('list').innerHTML=""; // clear list
	var html="";
	var d="";
	var mon=0;
	var mpk=0; // miles per kWh
  	for(var i=0; i<logs.length; i++) { // list month logs first
  		var listItem=document.createElement('li');
		listItem.index=i;
	 	listItem.classList.add('log-item');
		listItem.addEventListener('click', function(){logIndex=this.index; openLog(true);});
		d=logs[i].date;
		mon=parseInt(d.substr(5,2));
		thisMonth=mon;
		mon--; // months 0-11
		mon*=3;
		html=months.substr(mon,3)+" "+d.substr(0,4); // month logs date is Mon YYYY
		total.miles+=logs[i].miles;
		total.percent+=logs[i].percent;
		mpk=logs[i].miles/(capacity*logs[i].percent/100);
		mpk=Math.floor(mpk*10)/10;
		listItem.innerText=html+': '+logs[i].miles+'mi '+mpk;
		listItem.style.width=scr.w*mpk/5+'px';
		id('list').appendChild(listItem);
	}
	console.log('list '+charges.length+' charges');
	if(charges.length>0) {
		d=charges[0].date;
		mon=parseInt(d.substr(5,2))-1;
		mon*=3;
		listItem=document.createElement('li');
		listItem.innerText='this month ('+months.substr(mon,3)+')';
		listItem.style='font-weight:bold';
		id('list').appendChild(listItem);
  		for( i in charges) { // list this month's charges after month logs
  			var listItem=document.createElement('li');
			listItem.index=i;
	 	 	listItem.classList.add('log-item');
			listItem.addEventListener('click', function(){logIndex=this.index; openLog();});
			var itemText=document.createElement('span');
			console.log('charge log '+i+' date:'+charges[i].date+' miles:'+charges[i].miles+' from '+charges[i].startCharge+' to '+charges[i].endCharge);
  			d=charges[i].date;
  			mon=parseInt(d.substr(5,2));
  			if(mon!=thisMonth) thisMonth=mon;
  			listItem.innerText=d.substr(8,2)+' '+charges[i].startCharge+'-'+charges[i].endCharge+'% '; // add charge percents
  			listItem.innerText+='@'+charges[i].miles; // add mileage
  			if(i>0) {
  				mpk=(charges[i].miles-charges[i-1].miles)/(capacity*(charges[i-1].endCharge-charges[i].startCharge)/100);
  				mpk*=10;
  				mpk=Math.round(mpk);
  				mpk/=10;
  			}
  			if(i>0) listItem.style.width=scr.w*mpk/5+'px';
  			if(i>0) total.miles+=(charges[i].miles-charges[i-1].miles);
  			total.percent+=(charges[i].endCharge-charges[i].startCharge);
			id('list').appendChild(listItem);
  		}
	}
  	console.log('thisMonth: '+thisMonth);
  	console.log('totals: '+total.miles+' miles; '+total.percent+' %');
  	mpk=total.miles/(capacity*total.percent/100);
	mpk*=10;
	mpk=Math.round(mpk);
 	mpk/=10; // one decimal place
	id('headerTitle').innerText='Peugeot e208: '+mpk+' miles/kWh';
}
// DATA
function load() {
	var data=window.localStorage.getItem('ChargeData');
	if(!data) {
		latest=new Date(0).toString();
		message('NO DATA');
		return;
	}
	var json=JSON.parse(data);
	logs=json.logs;
	charges=json.charges;
	console.log(logs.length+' logs and '+charges.length+' read');
	logs.sort(function(a,b) {return Date.parse(a.date)-Date.parse(b.date)}); // date order
	charges.sort(function(a,b) {return Date.parse(a.date)-Date.parse(b.date)});
	populateList();
}
function save() {
	var data={'logs': logs,'charges':charges};
	var json=JSON.stringify(data);
	window.localStorage.setItem('ChargeData',json);
	console.log('data saved to ChargeData');
	latest=new Date().toString();
	window.localStorage.setItem('latest',latest);
}
// SOLID CODE
function connect() {
	message('CONNECT - logging in');
	try {
		auth.login({
    		oidcIssuer:"https://privatedatapod.com",
    		redirectUrl:window.location.href,
    		clientName:"Charge"
    	});
	}
	catch(error) {console.error(error.message);}
}
auth.handleIncomingRedirect({restorePreviousSession:true}).then(function(){
	if(session.info.isLoggedIn) {
		console.log('logged in as '+session.info.webId);
		message('LOGGED IN',false);
    	sync();
	}
});
async function sync() {
	if(!session.info.isLoggedIn) {connect(); return;} // ensure connected
	console.log('latest is '+latest);
	message('SYNC - DOWNLOAD?',true);
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/ChargeData.json',
	{ // ONLY RESTORE DATA FROM POD IF NEWER THAN CURRENT LOCAL DATA
		method: 'GET',
		headers: {'If-Modified-Since':latest}
	});
	console.log('response: '+response.ok);
	if(response.ok) {
		var body=await response.json();
		console.log('response - last modified: '+response.lastModified);
		logs=body.logs;
		charges=body.charges;
		console.log(logs.length+' logs and '+charges.length+' charges read');
		logs.sort(function(a,b) {return Date.parse(a.date)-Date.parse(b.date)}); // date order
		charges.sort(function(a,b) {return Date.parse(a.date)-Date.parse(b.date)});
		populateList();
		save();
		message(logs.length+' logs and '+charges.length+' charges downloaded',false);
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
  	console.log("UPLOAD");
	var fileName="drive/ChargeData.json";
	if(logs.length<1) {
		message('NO DATA');
		disconnect();
		return;
	}
	console.log(logs.length+" logs and "+charges.length+" charges - upload");
	var data={'logs': logs,"charges": charges};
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
    	message(logs.length+' logs uploaded',false);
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
// message MESSAGE
function message(text,clear) {
	console.log(text);
	if(clear) id('message').innerText=text;
	else id('message').innerText+='\n'+text;
	toggleDialog('messageDialog',true);
}
// START-UP CODE
scr.w=screen.width;
scr.h=screen.height;
console.log('screen size: '+scr.w+'x'+scr.h+'px');
// syncDay=window.localStorage.getItem('syncDay');
// console.log('latest sync: '+syncDay);
/*
if(!syncDay) {
	syncDay=new Date(0)/86400000; // default to 1970
	window.localStorage.setItem('syncDay',syncDay);
}

latest=window.localStorage.getItem('latest');
if(!latest) {
	latest=new Date(0).toString(); // default to 1970
	window.localStorage.setItem('latest',latest);
}
console.log('latest change: '+latest);
*/
load();
if(new Date()/86400000-syncDay>5) message('More than 5 days since last sync.');
/* SERVICE WORKER
if (navigator.serviceWorker.controller) {
	console.log('Active service worker found, no need to register')
} else { //Register the ServiceWorker
	navigator.serviceWorker.register('sw.js', {
		scope: '/Charge/'
	}).then(function(reg) {
		console.log('Service worker has been registered for scope:'+ reg.scope);
	});
}
*/