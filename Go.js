function id(el) {
    // console.log("return element whose id is "+el);
    return document.getElementById(el);
}
'use strict';
// GLOBAL VARIABLES
var dragStart={};
var words=[];
var word={};
var wordIndex=null;
// var record = {};
var step=0;
var cardIndex=0;
var cardStep=0;
var mode='none';
var lang='English';
var currentDialog;
var finds=[]; // NEW: list of words matching find term
var findIndex=null;
// var syncDay=null;
// solid session & authentication...
const auth=solidClientAuthentication;
const session=auth.getDefaultSession();
// TAP HEADER
id('header').addEventListener('click',function() {
	showDialog('syncDialog',true);
})
// TAP SYNC
id('buttonSync').addEventListener('click',function() {
	hide('syncDialog');
	connect();
});
// EVENT LISTENERS
id('main').addEventListener('touchstart', function(event) {
    dragStart.x=event.changedTouches[0].clientX;
    dragStart.y=event.changedTouches[0].clientY;
})
id('main').addEventListener('touchend', function(event) {
    var drag={};
    drag.x=dragStart.x-event.changedTouches[0].clientX;
    drag.y=dragStart.y-event.changedTouches[0].clientY;
    if(Math.abs(drag.y)>50) return; // ignore vertical drags
    if(drag.x<-50) { // drag right to EXIT
    	window.location.href='index.html';
    }
})
id('background').addEventListener('click',function() {
	console.log('close dialogs');
	hide('dataDialog');
	hide('restoreDialog');
	hide('findDialog');
	hide('flashcardDialog');
	hide('wordDialog');
	hide('wordPanel');
	show('buttonFind');
	show('buttonAdd');
	mode='none';
	/*
	id('findDialog').style.display='none';
	id('recordDialog').style.display='none';
	id('wordPanel').style.display='none';
	id('buttonFind').style.display='block';
	*/
})
// CLOSE DIALOG
id('curtain').addEventListener('click',function() {
	showDialog(currentDialog,false);
})
// JAPANESE flashcards
id('nihongoButton').addEventListener('click', function(e) {
	e.stopPropagation();
    lang = 'Japanese';
    mode='flashcards';
    id('flashcardDialog').innerHTML='日本語 flashcards';
    showDialog('flashcardDialog',true);
    hide('help');
    hide('buttonBack');
    show('buttonNext');
    show('wordPanel');
    flashcard(true);
})
// ENGLISH flashcards
id('angloButton').addEventListener('click', function(e) {
	e.stopPropagation();
    // id('buttonNextDone').innerHTML = 'NEXT';
    lang = 'English';
    mode='flashcards';
    // id('display').style.display = 'block';
    
    id('flashcardDialog').innerHTML='English flashcards';
    showDialog('flashcardDialog',true);
    hide('help'); // id('help').innerHTML = '';
    show('wordPanel');
    flashcard(true);
})
id('buttonFind').addEventListener('click',function() {
	console.log('FIND');
	mode='find';
	hide('wordPanel');
	showDialog('findDialog',true);
	hide('buttonFind');
	hide('help');
	findIndex=null;
	// id('findDialog').style.display='block';
	// id('buttonFind').style.display='none';
	// id('help').innerHTML = '';
})
id('find').addEventListener('click',function() {
    word=id('findField').value.toLowerCase();
    var i=word.indexOf(' ');
    if(i>0) word=word.substring(0,i);
    console.log("find "+word);
    i=0;
    var j=0;
    var found=false;
    record={};
    finds=[];
    console.log('search '+words.length+' words for '+word);
    while(i<words.length) {
    	found=false;
    	for(j=0;j<words[i].romaji.length;j++) {
    				if(words[i].romaji[j].indexOf(word)>=0) found=true;
    			}
    	for(j=0;j<words[i].anglo.length;j++) {
    				if(words[i].anglo[j].indexOf(word)>=0) found=true;
    			}
    	if(found) finds.push(i);
    	i++;
    }
    console.log(finds.length+' matching words');
    if (finds.length>0) { // if any matches...
        findIndex=0;
        showMatch(); // show first match
        show('wordPanel'); // id('display').style.display = 'block';
        if(finds.length>1) {
        	show('buttonBack');
        	show('buttonNext');
        }
        else {
        	hide('buttonBack');
        	hide('buttonNext');
        }
    }
    else hide('wordPanel'); // id('display').style.display = 'none';
});
id('buttonBack').addEventListener('click',function(e) {
	e.stopPropagation();
	console.log('BACK');
	if(mode=='find') {
		if(findIndex<1) findIndex=finds.length-1;
		else findIndex--;
		showMatch();
	}
})
id('buttonNext').addEventListener('click',function(e) {
	e.stopPropagation();
	console.log('NEXT');
	if(mode=='find') {
		findIndex++;
		if(findIndex==finds.length) findIndex=0;
		showMatch();
	}
	else if(mode=='flashcards') {
		if ((lang=='Japanese')&&(step<3)) { // reveal words one at a time
            step++;
            if (step==2) {
                id('kana').innerHTML = word.kana
                // id('title').innerHTML = 'kana';
            // } else if (step == 3) {
                id('romaji').innerHTML = word.romaji
                // id('title').innerHTML = 'Romaji';
            } else {
                id('anglo').innerHTML = word.anglo;
                // id('title').innerHTML = 'English';
            }
        } else if ((lang == 'English') && (step == 4)) { // reveal all Japanese at once
            id('kanji').innerHTML = word.kanji;
            id('kana').innerHTML = word.kana;
            id('romaji').innerHTML = word.romaji;
            step = 0;
        } else flashcard(false);
	}
})
id('wordPanel').addEventListener('click',function() {
	console.log('EDIT');
	hide('wordPanel');
    mode='edit';
    id('label').innerHTML='kanji';
    id('wordField').value=word.kanji;
    id('word').innerHTML=word.kanji+'/'+word.kana+'/'+word.romaji+'/'+word.anglo;
    id('label').innerHTML='kanji';
    id('wordField').value=word.kanji;
    step=1;
    id('nextSave').src='next.svg';
    show('buttonDelete');
    showDialog('wordDialog',true);
})
id('buttonAdd').addEventListener('click',function() {
    hide('wordPanel');
    mode='add';
    word={};
    step=1;
    id('word').innerHTML='';
    id('wordField').value='';
    wordIndex=-1;
    id('label').innerHTML="kanji";
    hide('buttonDelete');
    showDialog('wordDialog',true);
    hide('help');
    hide('buttonAdd');
});
// id('wordField').addEventListener('change',nextStep);
id('buttonDelete').addEventListener('click',function() {
    alert("DELETE WORD");
    words.splice(wordIndex,1);
    wordIndex=-1;
    save();
    hide('wordDialog');
    mode='none';
})
id('buttonNextSave').addEventListener('click',nextStep);
// RANDOM FLASHCARD
function flashcard(first) {
	console.log('FLASHCARD - first? '+first);
    if(first) {
        cardIndex=Math.floor(Math.random()*words.length);
        cardStep=1+Math.floor(Math.random()*5); // flashcards step by 1-5 words
        console.log("flashcard "+cardIndex +" step by "+cardStep);
    }
    console.log("flashcard "+cardIndex);
    wordIndex=cardIndex;
    word=words[wordIndex];
    console.log(word.kanji+','+word.kana+','+word.anglo);
    if(lang=='Japanese') {
        id('kanji').innerHTML=word.kanji;
        if(word.kanji) {
            id('kana').innerHTML='-';
            step=1;
        } else { // no kanji
            id('kana').innerHTML=word.kana;
            step=2;
        }
        id('romaji').innerHTML=id('anglo').innerHTML = '-';
    } else {
        id('anglo').innerHTML=word.anglo;
        id('kanji').innerHTML=id('kana').innerHTML=id('romaji').innerHTML='-';
        step=4;
    }
    console.log('wordPanel is '+id('wordPanel').style.display);
    cardIndex=(cardIndex+cardStep)%words.length; // ready for next flashcard
}
// LOAD VOCABULARY
function load() {
	var data=localStorage.getItem('GoData');
	if(!data) {
		message('NO DATA');
		latest=new Date(0);
		return;
	}
	console.log('data: '+data.length+' bytes');
    data=JSON.parse(data);
    latest=data.timestamp;
    if(!latest) latest=new Date(0);
    words=data.words;
    console.log(words.length+' words loaded - latest: '+words[words.length-1].romaji);
    id('wordCount').innerText=words.length+' words';
}
// SAVE VOCABULARY
function save() {
	console.log('save '+words.length+' words');
	var data={"timestamp":new Date(), "words":words}
	var json=JSON.stringify(data);
	window.localStorage.setItem('GoData',json);
	console.log('data saved to GoData');
}
/* BACKUP
function backup() {
    console.log("EXPORT");
    var fileName="GoData.json";
    var data={
        'words': words
    };
    var json=JSON.stringify(data);
    console.log(words.length+" words to save");
    var blob=new Blob([json],{type: "data:application/json"});
    var a=document.createElement('a');
    a.style.display='none';
    var url=window.URL.createObjectURL(blob);
    a.href=url;
    a.download=fileName;
    document.body.appendChild(a);
    a.click();
    alert(fileName+" saved to downloads folder");
    today=Math.floor(new Date().getTime()/86400000);
    window.localStorage.setItem('backupDay',today);
    id('dataMessage').innerText='';
    id('buttonRestore').disabled=false;
    hide('dataDialog');
}
*/
// SOLID CODE
function connect() {
	console.log('CONNECT - logging in');
	try {
		auth.login({
    		oidcIssuer:"https://privatedatapod.com",
    		redirectUrl:window.location.href,
    		clientName:"Go"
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
	var response=await session.fetch('https://elvinibbotson.privatedatapod.com/drive/GoData.json',
	{ // ONLY RESTORE DATA FROM POD IF NEWER THAN CURRENT LOCAL DATA
		method: 'GET',
		headers: {'If-Modified-Since':latest}
	});
	console.log('response: '+response.ok);
	if(response.ok) {
		var body=await response.json();
		console.log('response - last modified: '+response.lastModified);
		words=body.words;
		message(words.length+' words downloaded',false);
		save();
		disconnect();
	}
	else { // local data is newer - upload to pod
		message('no download - UPLOAD',false);
		upload();
	}
	// syncDay=new Date()/86400000;
	// window.localStorage.setItem('syncDay',syncDay);
	load(); // ensure working with latest dataset
}
async function upload() {
	if(!session.info.isLoggedIn) {connect(); return;} // ensure connected
  	console.log("BACKUP");
  	console.log(words.length+" words - upload");
	if(words.length<1) {
		message('NO DATA');
		disconnect();
		return;
	}
	var fileName="drive/GoData.json";
	var data={
        'words': words
    };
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
    	console.log('data uploaded, status: '+response.status);
    	message(items.length+' items uploaded');
    	// syncDay=new Date()/86400000;
		// window.localStorage.setItem('syncDay',syncDay);
		disconnect();
	}
	catch (error) {console.error(error.message);alert(error.message);}
}
async function disconnect() {
	var response=await session.logout({logoutType: 'app'});
	console.log('logout response: ${response.status}');
}
// DISPLAY MESSAGE
function message(text) {
	id('message').innerText=text;
	showDialog('messageDialog',true);
}
// UTILITIES
function nextStep() {
	// ******* COULD ALL GO IN BUTTONNEXTSAVE LISTENER?  *********
	console.log("input: " + id('wordField').value);
    // if (id('buttonNextSave').innerHTML == 'NEXT') {
    if(step<4) {
        if(step==1) { // kanji
            word.kanji = id('wordField').value;
            console.log('kanji:' + word.kanji);
            id('word').innerHTML=word.kanji; // id('dialogTitle').innerHTML = word.kanji;
            step++;
            // id('label').innerHTML = 'kana';
            id('label').innerHTML="kana";
            if (mode=='edit') id('wordField').value=word.kana;
            else id('wordField').value='';
        } else if (step == 2) { // kana
            word.kana=id('wordField').value.split(",");
            console.log('kana:'+word.kana);
            id('word').innerHTML+='/'+word.kana;
            // id('dialogTitle').innerHTML += " " + record.kana;
            step++;
            id('label').innerHTML="romaji";
            // id('label').innerHTML = 'romaji';
            if (mode == 'edit') id('wordField').value=word.romaji;
            else id('wordField').value='';
        } else if (step==3) { // romaji
            word.romaji=id('wordField').value.toLowerCase().split(",");
            for(var i=0;i<word.romaji.length;i++) { // strip any spaces following commas
                var w=word.romaji[i];
                while (w.charAt(0)==' ') w=w.slice(1);
                word.romaji[i]=w;
            }
            console.log('romaji:'+word.romaji);
            id('word').innerHTML+='/'+word.romaji;
            id('label').innerHTML='English'; // += " " + record.romaji;
            step++;
            // id('label').innerHTML = 'English';
            if(mode=='edit') id('wordField').value=word.anglo;
            else id('wordField').value='';
            id('nextSave').src='tick.svg';
            // id('buttonNextSave').innerHTML = 'SAVE';
        }
        return;
    }
    // reach here after entering English word (step 4)
    word.anglo=id('wordField').value.toLowerCase().split(",");
    for(var i=0;i<word.anglo.length;i++) { // strip any spaces following commas
        var w=word.anglo[i];
        while(w.charAt(0)==' ') w=w.slice(1);
        word.anglo[i]=w;
    }
    id('word').innerHTML+='/'+word.anglo;
    // id('dialogTitle').innerHTML += " " + record.anglo; // ****** no point? ******
    console.log("SAVE");
    hide('wordDialog');
    // id('recordDialog').style.display = 'none';
    console.log("save " + word.kanji + "; " + word.kana + "; " + word.romaji + "; " + word.anglo);
	if(wordIndex<0) words.push(word);
	else words[wordIndex]=word;
	save();
    // check if this word/phrase is already in the records array - if so display alert
	/* old code for IndexedDB...
    var dbTransaction = db.transaction('go', "readwrite");
    console.log("transaction ready");
    var dbObjectStore = dbTransaction.objectStore('go');
    console.log("objectStore ready");
    if (recordIndex < 0) { // add new record
        var request = dbObjectStore.add(record);
        // request.onsuccess = function(event) {console.log("record added - id is "+event.target.id);};
        request.onsuccess = function(event) {
            record.id = event.target.result;
            console.log("record added - id is " + record.id);
            // insert into records array
            var i = 0;
            var found = false;
            while ((i < records.length) && !found) {
                // console.log("record "+i+" date: "+records[i].date);
                if (records[i].date > record.date) found = true;
                else i++;
            }
            records.splice(i, 0, record);
            qFocus = null;
            id('count').innerHTML = records.length;
        };
        request.onerror = function(event) {
            console.log("error adding new record");
        };
    } else { // update record
        var request = dbObjectStore.put(record); // update record in database
        request.onsuccess = function(event) {
            console.log("record " + record.id + " updated");
        };
        request.onerror = function(event) {
            console.log("error updating record " + record.id);
        };
    }
    */
    // id('title').innerHTML = "saved";
    id('kanji').innerHTML=word.kanji;
    id('kana').innerHTML=word.kana;
    id('romaji').innerHTML=word.romaji;
    id('anglo').innerHTML=word.anglo;
    // id('buttonNextDone').innerHTML = 'DONE';
    hide('buttonBack');
    hide('buttonNext');
    show('wordPanel');
    show('buttonAdd');
    // id('display').style.display = 'block';
}
function showMatch() {
	wordIndex=finds[findIndex];
    word=words[wordIndex];
    id('kanji').innerHTML=word.kanji;
    id('kana').innerHTML=word.kana;
    id('romaji').innerHTML=word.romaji;
    id('anglo').innerHTML=word.anglo;
}
function showDialog(dialog,show) {
    console.log('show '+dialog+': '+show);
    if(currentDialog) id(currentDialog).style.display='none';
    if(show) {
        id(dialog).style.display='block';
        currentDialog=dialog;
        // hide('buttonAdd');
        // hide('buttonFind');
        id('curtain').style.height='100%';
    }
    else {
        id(dialog).style.display='none';
        currentDialog=null;
        // hide('buttonAdd');
        // hide ('buttonFind');
        id('curtain').style.height='0';
    }
    console.log('current dialog: '+currentDialog);
}
function show(d) {
	console.log('show '+d);
	id(d).style.display='block';
	console.log(d+' is '+id(d).style.display);
}
function hide(d) {
	console.log('hide '+d);
	// if(d=='wordPanel') return;
	id(d).style.display='none';
}
function message(text) {
	id('message').innerText=text;
	showDialog('messageDialog',true);
}
// START-UP CODE
console.log("STARTING");
console.log('screen size: '+screen.width+'x'+screen.height);
load();
/* implement service worker if browser is PWA friendly
if (navigator.serviceWorker.controller) {
    console.log('Active service worker found, no need to register')
} else { //Register the ServiceWorker
    navigator.serviceWorker.register('sw.js').then(function(reg) {
        console.log('Service worker has been registered for scope:' + reg.scope);
    });
}
*/