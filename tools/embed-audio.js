#!/usr/bin/env node
/* Zet audio/sem-wrapped-N.mp3 om in js/sem-audio.js (base64 data-URI's) zodat de single-file/Artifact-build ook geluid heeft */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'audio');
const files = fs.readdirSync(dir).filter(f => /^sem-wrapped-\d+\.mp3$/.test(f)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
const out = files.map(f => 'data:audio/mpeg;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64'));
fs.writeFileSync(path.join(__dirname, '..', 'js', 'sem-audio.js'), '/* gegenereerd door tools/embed-audio.js — niet met de hand wijzigen */\nwindow.Lumo = window.Lumo || {};\nwindow.Lumo.semAudio = ' + JSON.stringify(out) + ';\n');
console.log('js/sem-audio.js', files.length, 'clips');
