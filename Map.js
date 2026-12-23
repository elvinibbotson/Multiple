	"use strict";
	var mode=null;
	var map; // Leaflet map
	var scale; // scale bar
	var x,y; 
	var json;
	var routing=false; // creating new route
	var ready=false;
	var tracking=false; // tracking GPS
	var following=false; // just following GPS
	var viewing=false; // viewing mmap while tracking
	var paused=false; // paused tracking
	var listIndex=0;
	var routeStart; // marker at start of route
	var track; // route polyline on map
	var trace; // track polyline on map
	var trackpoints=[]; // array of track objects - locations, altitudes, timestamps
	var route;
	var routes=[];
	var place={}; // place name, location, etc
	var places=[]; // places resulting from 'find...' query
	var nodes=[]; // array of route node locations
	var unit='km';
	var zoom=10;
	var loc={};
	var lastLoc={};
	var fix;
	var lng,lat,dist,distance,ascent,duration; // fix & track data
	var deg = "&#176;";
	var compass="N  NNENE ENEE  ESESE SSES  SSWSW WSWW  WNWNW NNWN  ";
	var months="JanFebMarAprMayJunJulAugSepOctNovDec";
	var orsKey='5b3ce3597851110001cf6248d5e4d2e21e83467881592bdc4faa6001';
	var notifications=[];
	// EVENT HANDLERS
	id('modeButton').addEventListener('click', function(){
		if(mode=='walk') mode='bike';
		else mode='walk';
		setMode();
	});
	id('plusButton').addEventListener('click',function(){
		map.zoomIn();
		zoom=map.getZoom();
		save(); // window.localStorage.setItem('zoom',zoom);
		console.log('zoom in to '+zoom);
	});
	id('minusButton').addEventListener('click',function(){
		map.zoomOut();
		zoom=map.getZoom();
		save(); // window.localStorage.setItem('zoom',zoom);
		console.log('zoom out to '+zoom);
	});
	id("actionButton").addEventListener("click",getFix);
	id('followButton').addEventListener('click',follow);
	id('trackButton').addEventListener('click',track);
	id("saveButton").addEventListener("click",saveRoute);
	id('exitButton').addEventListener('click',function() {
		console.log('exit');
		window.location.href='index.html';
	})
	id('moreButton').addEventListener('click',function(){
		show('moreButton',false);
		show('exitButton',false);
		show('moreControls',true);
		console.log('moreControls visible? '+id('moreControls').style.display);
	});
	id('routeButton').addEventListener('click',function(){
		routing=true;
		distance=0;
		dist=0;
		ascent=null;
		lastLoc={};
		nodes=[];
		var node={};
		show('actionButton',false);
		show('moreControls',false);
		show('routing',true);
		if(track) track.remove(); // remove any earlier route...
		if(routeStart) routeStart.remove(); // ...and start marker
	});
	id('cancelRouting').addEventListener('click',function() {
		routing=false;
		show('routing',false);
		show('actionButton',true);
		show('moreButton',true);
		track.remove();
		routeStart.remove();
	})
	id('finishButton').addEventListener('click',finishRoute);
	id('routesButton').addEventListener('click',listRoutes);
	id('routeName').addEventListener('change',renameRoute);
	id('loadButton').addEventListener('click',loadRoute);
	id('deleteButton').addEventListener('click',deleteRoute);
	id('unitButton').addEventListener('click',function(){
		scale.remove();
		if(unit=='km') unit='mi';
		else unit='km'; // toggle distance unit
		addScale();
		id('unitButton').innerHTML=unit;
		save(); // window.localStorage.setItem('unit',unit);
		if(distance>0) {
			dist=distance/((unit=='km.')?1000:1609); // km/mi
			id('routeDistance').innerText=decimal(dist)+unit;
		}
	});
	id("cancelSave").addEventListener("click", function(){
	  show('saveDialog',false);
	  show('moreButton',true);
	  routing=false;
	  nodes=[];
	});
	var sw=screen.width;
	var sh=screen.height;
	console.log("screen size: "+sw+"x"+sh);
	id('map').style.width=sw+'px';
	id('map').style.height=sh+'px';
	id('locus').style.left=(sw/2-12)+'px';
	id('locus').style.top=(sh/2-12)+'px';
	show('map',true);
	show('locus',true);
	show('controls',false);
	show('plusButton',true);
	show('minusButton',true);
	show('actionButton',true);
	show('moreButton',true);
	show('moreControls',false);
	show('routeButton',true);
	show('routesButton',true);
	show('modeButton',true);
	show('unitButton',true);
	load(); // get saved settings and routes
	console.log('unit: '+unit);
	id('unitButton').innerHTML=unit;
	map=L.map('map',{zoomControl: false}).setView([lat,lng],zoom); // default location in Derbyshire
	addScale();
	setMode();
	map.on('moveend',save);
	map.on('zoom',function(){
		zoom=map.getZoom();
		window.localStorage.setItem('zoom',zoom);
	});
	map.on('click',mapTap);
	map.on('locationfound',function(e) {
		loc.latlng=e.latlng;
		if(!viewing) centreMap(); // map follows location unless viewing
		loc.alt=Math.round(e.altitude);
		loc.time=e.timestamp;
		console.log('location is '+loc.latlng+' altitude: '+loc.alt+' time: '+loc.time);
		if(!tracking) return;
		if(trackpoints.length<1) {
			addTP(loc.latlng); // ...add first trackpoint
			lastLoc.latlng=loc.latlng;
			lastLoc.time=loc.time;
			lastLoc.alt=loc.alt;
			duration=0;
		}
		else {
			console.log('lastLoc: '+lastLoc.latlng+'; fix at '+loc.latlng);
			dist=Math.round(map.distance(loc.latlng,lastLoc.latlng));
			console.log('fix - distance: '+dist+'m');
			if(dist>10) { // trackpoints every 10m INCREASE THIS?
				addTP(loc.latlng);
				lastLoc.latlng=loc.latlng;
				duration+=(loc.time-lastLoc.time);
				lastLoc.time=loc.time;
				distance+=dist;
			}
			else { // check if pausing
				if((loc.time-lastLoc.time)>60000) { // moved <10m in 1 minute
					lastLoc.time=loc.time; // ensure pause not added to duration
				}
			}
			var txt='';
			var elapsed=duration/60000; // minutes
			txt=Math.floor(elapsed/60)+':'; // HH:
			console.log('hours: '+txt);
			elapsed%=60; // minutes
			elapsed=Math.floor(elapsed);
			if(elapsed<10) txt+='0';
			txt+=elapsed; // HH:MM
			console.log('elapsed time: '+txt);
			id('duration').innerText=txt;
			dist=distance/1000; // km 
			if(unit=='mi') dist*=0.621371192; // miles
			console.log('distance: '+dist)
			txt=decimal(dist)+' '+unit;
			id('distance').innerText=txt; // 1 decimal
			var speed=e.speed*3.6; // kph
			console.log('speed: '+speed);
			if(!speed) speed=0;
			if(unit=='mi') speed*=0.621371192; // mph
			txt=Math.round(speed);
			if(unit=='km') txt+=' kph';
			else txt+=' mph';
			id('speed').innerText=txt;
		}
	});
	map.on('locationerror',onLocationError);
	function onLocationError(e) {
		alert(e.message);
	}
	// SET MODE
	function setMode() {
		if(mode=='walk') L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    		maxZoom: 19,
    		attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
		}).addTo(map);
		else L.tileLayer('https://dev.c.tile.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', {
    		maxZoom: 20,
    		attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CyclOSM'
		}).addTo(map);
		id('modeButton').innerText=mode;
		save(); // window.localStorage.setItem('mode',mode);
	}
	// STOP VIEWING AFTER 30 SECONDS AND CONTINUE TRACKING
	function stopViewing() {
		viewing=false;
	}
	// TAP MAP
	function mapTap(e) {
		console.log('tap map at '+e.latlng+' - routing: '+routing);
		if(id('goMode').style.display=='block') show('goModes',false);
		else if(routing) {
			console.log('add node '+nodes.length);
			var node={};
			node.latlng=e.latlng;
			node.alt=0;
			nodes.push(node);
			if(nodes.length<2) {
				lastLoc.latlng=e.latlng;
				routeStart=new L.circle(e.latlng,{
					color: '#F00',
					radius: 10
				});
				routeStart.addTo(map);
				return;
			}
			dist=Math.round(map.distance(e.latlng,lastLoc.latlng));
			lastLoc.latlng=e.latlng;
			distance+=dist;
			console.log('distance: '+distance+'m; unit: '+unit);
			if(nodes.length==2) track=L.polyline([nodes[0].latlng,nodes[1].latlng],{color:'red',weight:9,opacity:0.25}).addTo(map);
			else if(nodes.length>2) track.addLatLng(node.latlng);
			dist=distance/((unit=='km.')?1000:1609); // km/mi
			id('routeDistance').innerText=decimal(dist)+unit;
			console.log(nodes.length+' nodes in route');
		}
		else if(id('controls').style.display=='block') {
			console.log('hide controls');
			show('controls',false);
			show('moreControls',false);
		}
		else if(id('listScreen').style.display=='block') show('listScreen',false);
		else if(id('routeDetail').style.display=='block') show('routeDetail',false);
		else {
			console.log('show controls');
			id('findText').value='';
			show('controls',true);
			show('moreButton',true);
			show('exitButton',true);
			console.log('controls: '+id('controls').style.display);
		}
	}
	// ADD TRACKPOINT
	function addTP() {
		var tp={};
		tp.latlng=loc.latlng;
		tp.alt=loc.alt;
		tp.time=loc.time;
		trackpoints.push(tp);
		if(trackpoints.length<2) {
			ascent=0;
			return;
		}
		var climb=tp.alt-lastLoc.alt; // WAS (tp.alt-trackpoints[trackpoints.length-2].alt);
		if(climb>0) ascent+=climb;
		lastLoc.alt=tp.alt;
		if(trackpoints.length==2) trace=L.polyline([trackpoints[0].latlng,trackpoints[1].latlng],{color:'black',weight:9,opacity:0.25}).addTo(map);
		else if(trackpoints.length>2) trace.addLatLng(tp.latlng);
	}
	// LOCATION FIX
	function getFix() { // get fix on current location
		console.log('get a fix');
		map.locate({watch: false, setView: false, enableHighAccuracy: true});
		id('actionButton').style.background='url("go.svg") center center no-repeat';
		id("actionButton").removeEventListener("click",getFix);
		id("actionButton").addEventListener("click",goMode);
		ready=true;
		window.setTimeout(timeUp,10000); // revert to fix button after 10 secs
	}
	function timeUp() {
		if(tracking||following) return;
		console.log("time's up - back to fix button");
		id("actionButton").style.background='url("fix.svg") center center no-repeat';
		id("actionButton").removeEventListener("click", goMode);
		id("actionButton").addEventListener("click", getFix);
		ready=false;
	}
	// TRACK/FOLLOW OPTION
	function goMode() {
		show('actionButton',false);
		show('goMode',true);
	}
	// TRACKING FUNCTIONS
	function follow() { // start following GPS
		ready=false;
		following=true;
		viewing=false;
		loc={};
		map.locate({watch:true, setView: false, enableHighAccuracy: true});
		id('actionButton').style.background='url("stop.svg") center center no-repeat';
		show('actionButton',true);
		id("actionButton").removeEventListener("click",goMode);
		id("actionButton").addEventListener("click",cease);
		show('goMode',false);
	}
	function track() { // start tracking location
		ready=false;
		tracking=true;
		viewing=false;
		trackpoints=[];
		loc={};
		lastLoc={};
		distance=0;
		duration=0;
		ascent=0;
		show('dash',true);
		show('moreControls', false);
		id('duration').innerText='0:00';
		id('distance').innerText='0 '+unit;
		var txt='0 ';
		if(unit=='km') txt+=' kph';
		else txt+='mph';
		id('speed').innerText=txt;
		if(trace) trace.remove();
		map.locate({watch:true, setView: false, enableHighAccuracy: true});
		id('actionButton').style.background='url("stop.svg") center center no-repeat';
		show('actionButton',true);
		id("actionButton").removeEventListener("click",goMode);
		id("actionButton").addEventListener("click", cease);
		show('goMode',false);
		show('moreButton',false);
	}
	function locationError(error) {
		var message="";
		switch (error.code) {
			case error.PERMISSION_DENIED:
				message="location request denied";
				break;
			case error.POSITION_UNAVAILABLE:
				message="location not available";
				break;
			case error.TIMEOUT:
				message="location timeout";
				break;
			case error.UNKNOWN_ERROR:
				message="unknown loaction error";
		}
		alert(message);
	}
	// STOP TRACKING
	function cease(event) {
		map.stopLocate();
		show('dash',false);
		following=tracking=false;
		if(trackpoints.length>5) { // offer to save track
			name='';
			var now=new Date();
			var name=now.getFullYear()+months.substr(now.getMonth()*3,3);
			var n=now.getDate();
			if(n<10) name+='0';
			name+=(n+'-'); // YYYYmonDD-
			n=now.getHours();
			if(n<10) name+="0";
			name+=(n+":");
			n=now.getMinutes();
			if(n<10) name+="0";
			name+=n; // YYmonDD-HH:mm
			id("saveName").value=name;
			dist=distance/1000; // km
			if(unit=='mi') dist*=0.621371;
			dist=decimal(dist); // one decimal place
			ascent=Math.round(ascent); // whole m
			id('saveDistance').innerText=dist+unit;
			id('saveAscent').innerText=ascent+'m';
			show('saveDialog',true);
		}
		else show('moreButton',true);
		id('actionButton').style.background='url("fix.svg") center center no-repeat';
		id("actionButton").removeEventListener("click",cease);
		id("actionButton").addEventListener("click",getFix);
	}
	// POSITION MAP
	function centreMap() { // move map to current location
		console.log('centreMap at '+loc.latlng);
		map.setView(loc.latlng,zoom);
		// var i,x,y;
		save();
	}
	// FINISH ROUTING
	function finishRoute() {
		routing=false;
		show('routing',false);
		show('actionButton',true);
		dist=Math.round(dist*10)/10; // 1 decimal place
		id('saveDistance').innerText=dist+unit;
		if(ascent!=null) id('saveAscent').innerText=Math.round(ascent)+'m';
		else id('saveAscent').innerText='n/a';
		show('saveDialog',true);
	}
	// SAVE TRACK/ROUTE
	function saveRoute() {
		var route={};
		route.name=id("saveName").value;  // NEW
		route.distance=distance;
		route.ascent=ascent;
		if(trackpoints.length>0) { // stop tracking - save track as route
			route.nodes=[];
			for(var i=0;i<trackpoints.length;i++) {
				route.nodes[i]={};
				route.nodes[i].latlng=trackpoints[i].latlng;
				route.nodes[i].alt=trackpoints[i].alt;
			}
		}
		else if(nodes.length>0) route.nodes=nodes; // save new route
		routes.push(route); // NEW
		save(); // NEW
		distance=0;
		show('saveDialog',false);
	}
	// LIST ROUTES
	function listRoutes() {
		console.log('list '+routes.length+' routes');
		if(routes.length<1) return; // NEW
		id('list').innerHTML='';
		var listItem=document.createElement('li');
		listItem.innerHTML='<b>ROUTES</b>';
		id('list').appendChild(listItem);
		for(var i=0;i<routes.length;i++) { // NEW
  			listItem = document.createElement('li');
  			listItem.index=i;
  			listItem.innerText=routes[i].name; // NEW
  			listItem.addEventListener('click',function(){listIndex=this.index; showRouteDetail();}); // select a route
			id('list').appendChild(listItem);
  		}
		show('listScreen',true);
		show('controls',false);
		show('moreControls',false);
	}
	// SHOW ROUTE DETAIL
	function showRouteDetail() {
		var route=routes[listIndex]; // NEW
		distance=parseInt(route.distance)/1000; // km
		if(unit=='mi') distance*=0.621371192;
		distance=decimal(distance);
		id('routeName').value=route.name;
		id('routeLength').innerText=distance+unit;
		id('routeAscent').innerText=Math.round(route.ascent)+'m';
		show('listScreen',false);
		show('routeDetail',true);
	}
	// RENAME ROUTE
	function renameRoute() {
		var oldName=routes[listIndex].name; // routeNames[listIndex];
		var newName=id('routeName').value;
		routes[listIndex].name=newName; // routeNames[listIndex]=newName;
		save(); // NEW
	}
	// DATA
	function load() {
		var data=window.localStorage.getItem('MapData');
		if(!data) { // 1st time - use defaults
			lng=-1.75;
			lat=53.5;
			mode='walk';
			unit='km';
			zoom=10;
			routes=[];
		}
		else {
			data=JSON.parse(data);
			lng=data.lng;
			lat=data.lat;
			mode=data.mode;
			unit=data.unit;
			zoom=data.zoom;
			routes=data.routes;
		}
		loc.latlng=[lat,lng];
	}
	function save() {
		var data={};
		var location=map.getCenter();
		data.lng=location.lng;
		data.lat=location.lat;
		data.mode=mode;
		data.unit=unit;
		data.zoom=zoom;
		data.routes=routes;
		data=JSON.stringify(data);
		window.localStorage.setItem('MapData',data);
		if(tracking) {
			viewing=true;
			window.setTimeout(stopViewing,30000);
		}
	}
	// LOAD ROUTE
	function loadRoute() {
		route=routes[listIndex];
		distance=parseInt(route.distance);
		nodes=route.nodes;
		dist=0;
		show('routeDetail',false);
		loc.latlng=nodes[0].latlng; // NEW
		centreMap();
		var points=[];
		for(var i=0;i<nodes.length;i++) {
			points[i]=nodes[i].latlng;
		}
		track=L.polyline(points,{color:'red',weight:9,opacity:0.25}).addTo(map);
	}
	// DELETE ROUTE
	function deleteRoute() {
		var name=routes[listIndex].name; // NEW
		var del=confirm('delete route '+name);
		console.log('del is '+del);
		if(del===false) return;
		routes.splice(listIndex,1); // routeNames.splice(listIndex,1);
		save(); // NEW
		show('routeDetail',false);
		listRoutes();
	}
    // UTILITY FUNCTIONS
    function addScale() {
    	var options={'position':'topright','maxWidth':(sw*0.75),'metric':(unit=='km'),'imperial':(unit=='mi')};
		scale=L.control.scale(options);
		scale.addTo(map); // scale bar
    }
	function decimal(n) {
	    return Math.floor(n * 10 + 0.5) / 10;
	}
	function show(element,visible) {
		console.log('show '+element+' - '+visible);
	    id(element).style.display=(visible)?'block':'none';
	}
	function id(el) {
	    return document.getElementById(el);
	}