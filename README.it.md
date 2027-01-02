[English](README.md) | [Français](README.fr.md) | [Español](README.es.md) | **Italiano** | [Deutsch](README.de.md) | [简体中文](README.zh-cn.md) | [繁體中文](README.zh-tw.md)

# ESP3D-WEBUI 3.X ![ESP3D-WEBUI](https://img.shields.io/badge/dynamic/json?label=Version&query=$.version&url=https://raw.githubusercontent.com/luc-github/ESP3D-WEBUI/refs/heads/3.X/info.json)

Utilizza Preact, su suggerimento di @aganov  
Riscritto su suggerimento di @alxblog per utilizzare correttamente l'API di Preact e un codice CSS più leggero: spectre.css al posto di Bootstrap 4.x

Compatibile solo con [ESP3DLib 3.0](https://github.com/luc-github/ESP3DLib/tree/3.0), [ESP3D 3.X](https://github.com/luc-github/ESP3D/tree/3.X), [grblHAL](https://github.com/grblHAL), [ESP3D-TFT 1.0](https://github.com/luc-github/ESP3D-TFT/tree/main)

![ESP3D-WEBUI](https://img.shields.io/badge/dynamic/json?label=Development&query=$.devt&color=green&style=plastic&url=https://raw.githubusercontent.com/luc-github/ESP3D-WEBUI/refs/heads/3.X/info.json)
![GitHub last commit (branch)](https://img.shields.io/github/last-commit/luc-github/ESP3D-WEBUI/3.X?style=plastic) 
[![github-ci](https://github.com/luc-github/ESP3D-WEBUI/actions/workflows/build-ci.yml/badge.svg?branch=3.X)](https://github.com/luc-github/ESP3D-WEBUI/actions/workflows/build-ci.yml)  

> [!WARNING]
>### Esclusione di responsabilità
> Il software è fornito «così com'è», senza garanzie di alcun tipo, esplicite o implicite, incluse, a titolo esemplificativo, le garanzie di commerciabilità, idoneità a uno scopo particolare e non violazione. In nessun caso gli autori o i titolari del copyright saranno responsabili per qualsiasi reclamo, danno o altra responsabilità, sia in un'azione contrattuale, extracontrattuale o di altro tipo, derivante dal software, dal suo utilizzo o da altre operazioni con il software, o in relazione a essi.
> È essenziale leggere attentamente e comprendere questa esclusione di responsabilità prima di utilizzare questo software e i suoi componenti. Se non si è d'accordo con una qualsiasi parte di questa esclusione di responsabilità, si prega di non utilizzare il software.

### Installare gli strumenti di sviluppo

1 - Installare l'attuale versione LTS di Node.js (testato con v24.23.0)

```
node -v
v24.23.0

npm -v
12.2.3
```

2 - Scaricare tutti i pacchetti necessari nella cartella ESP3D-WEBUI (radice del repository)

```
npm install
```

### Avviare il server di sviluppo

Nella cartella ESP3D-WEBUI (radice del repository)

```
npm run dev-<system>-<firmware>
```

-   dove `<system>` è `cnc` (sistema CNC, laser, mandrino...), `printer` (stampante 3D), `sand` (tavolo a sabbia)
-   dove `<firmware>` è:
    -   `grbl`, `grblhal` per `cnc`
    -   `marlin`, `marlin-embedded` (esp3dlib), `repetier`, `smoothieware` per `printer`
    -   `grbl` per `sand`

Questo comando apre http://localhost:8088, che mostra l'interfaccia web tramite un server di test locale

### Generare index.html.gz nella cartella /dist

Nella cartella ESP3D-WEBUI (radice del repository)

```
npm run buildall
```

Questo comando genera la versione di produzione per ogni destinazione e ogni firmware nella cartella dist

Per generare un index.html.gz specifico

```
npm run <system>-<firmware>
```

-   dove `<system>` è `cnc` (sistema CNC, laser, mandrino...), `printer` (stampante 3D), `sand` (tavolo a sabbia)
-   dove `<firmware>` è:
    -   `grbl`, `grblhal` per `cnc`
    -   `marlin`, `marlin-embedded` (esp3dlib), `repetier`, `smoothieware` per `printer`
    -   `grbl` per `sand`

# Chat

ESP3D è su Discord: https://discord.gg/Z4ujTwE

# Servono altre informazioni su ESP3D-WEBUI e sui progetti legati a ESP3D?

Visitare https://esp3d.io/it/


## Sponsor
<div align="center">
   <div style="display:flex; flex-wrap:wrap; gap:20px; justify-content:center; margin-bottom:20px">
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-0.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-0.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-1.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-1.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-2.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-2.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-3.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-3.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-4.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-4.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-5.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-5.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-6.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-6.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-7.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-7.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-8.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-8.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/diamond-9.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/diamond-9.svg" style="max-width:400px; width:auto; height:auto"></a>
   </div>
   <div style="display:flex; flex-wrap:wrap; gap:20px; justify-content:center; margin-bottom:20px">
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-0.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-0.svg?v=1" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-1.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-1.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-2.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-2.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-3.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-3.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-4.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-4.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-5.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-5.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-6.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-6.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-7.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-7.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-8.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-8.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/platinum-9.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/platinum-9.svg" style="max-width:400px; width:auto; height:auto"></a>
   </div>
   <div style="display:flex; flex-wrap:wrap; gap:20px; justify-content:center; margin-bottom:20px">
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-0.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-0.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-11.html?1" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-11.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-2.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-2.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-3.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-3.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-4.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-4.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-5.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-5.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-6.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-6.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-7.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-7.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-8.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-8.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/gold-9.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/gold-9.svg" style="max-width:400px; width:auto; height:auto"></a>
   </div>
   <div style="display:flex; flex-wrap:wrap; gap:20px; justify-content:center; margin-bottom:20px">
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-0.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-0.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-1.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-1.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-2.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-2.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-3.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-3.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-4.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-4.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-5.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-5.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-6.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-6.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-7.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-7.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-8.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-8.svg" style="max-width:400px; width:auto; height:auto"></a>
       <a href="https://luc-github.github.io/sponsors/esp3d-webui/silver-9.html" target="_blank" rel="noopener noreferrer"><img src="https://luc-github.github.io/sponsors/esp3d-webui/silver-9.svg" style="max-width:400px; width:auto; height:auto"></a>
   </div>
   Sostenere lo sviluppo di ESP3D-WEBUI - <a href="https://esp3d.io/it/sponsoring/" target="_blank" rel="noopener noreferrer">Diventare sponsor</a>
</div>


     

<center><a href="https://esp3d.io/donate/?project=ESP3D-WEBUI"><img src="https://raw.githubusercontent.com/luc-github/luc-github/main/btn_donate.png"/></a></center>

## Riconoscimenti

- [Preact](https://preactjs.com/) (MIT): libreria per l'interfaccia.
- [Spectre.css](https://picturepan2.github.io/spectre/) (MIT): framework CSS, che include normalize.css (MIT).
- [Feather](https://feathericons.com/) (MIT): icone, tramite [preact-feather](https://www.npmjs.com/package/preact-feather) (MIT).

I testi completi delle licenze si trovano in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Collaboratori ✨

Grazie a tutte queste persone meravigliose: consultare l'[elenco dei collaboratori](README.md#contributors-).
