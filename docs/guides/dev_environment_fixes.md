# Development environment fixes

## Linux: the dev WebSocket server cannot use its port

Allow node to bind privileged ports:

```sh
sudo apt-get install libcap2-bin
sudo setcap cap_net_bind_service=+ep `readlink -f \`which node\``
```

## Linux: `'` and `"` need a space to be displayed

Use the US keyboard layout:

```sh
setxkbmap -layout us
```

## Sass division warning

```sh
npm install -g sass-migrator
sass-migrator division **/*.scss
```

On Windows, the script policy must be changed first:

```powershell
Get-ExecutionPolicy -List
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

When done, put back the default (the value given by the first `Get-ExecutionPolicy -List`), for example:

```powershell
Set-ExecutionPolicy -ExecutionPolicy Restricted -Scope CurrentUser
```
