# Monta dist\NecoWeb-Instalador.exe com a extensão dentro. A versão é a do manifest.json.
# Só usa o que já vem no Windows: PowerShell 5.1 e o csc do .NET Framework.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot
$dist = Join-Path $raiz 'dist'
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('necoweb-' + [guid]::NewGuid())
$versao = (Get-Content "$raiz\manifest.json" -Raw -Encoding UTF8 | ConvertFrom-Json).version
New-Item -ItemType Directory -Force $dist, "$tmp\ext" | Out-Null
try {
  # Só o que o Chrome usa. Teste, ferramenta e LEIAME não vão.
  foreach ($i in 'manifest.json', 'conteudo.js', 'js', 'css', 'popup', 'assets') { Copy-Item "$raiz\$i" "$tmp\ext" -Recurse }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::CreateFromDirectory("$tmp\ext", "$tmp\extensao.zip")

  # .ico = cabeçalho + os PNGs que já existem
  $png = 16, 32, 48, 128 | ForEach-Object { , [IO.File]::ReadAllBytes("$raiz\assets\icone-$_.png") }
  $w = New-Object IO.BinaryWriter ([IO.File]::Create("$tmp\neco.ico"))
  $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]4)
  $pos = 6 + 16 * 4; $n = 0
  foreach ($t in 16, 32, 48, 128) {
    $w.Write([byte]$t); $w.Write([byte]$t); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]32)
    $w.Write([uint32]$png[$n].Length); $w.Write([uint32]$pos)
    $pos += $png[$n].Length; $n++
  }
  foreach ($p in $png) { $w.Write([byte[]]$p) }
  $w.Close()

  @"
[assembly: System.Reflection.AssemblyTitle("Instalador da NecoWeb")]
[assembly: System.Reflection.AssemblyProduct("NecoWeb")]
[assembly: System.Reflection.AssemblyVersion("$versao.0")]
[assembly: System.Reflection.AssemblyFileVersion("$versao.0")]
"@ | Out-File "$tmp\versao.cs" -Encoding utf8

  $sprites = 'idle', 'victory', 'ouch' | ForEach-Object { "/resource:$raiz\assets\neco\aacc\$_.png,$_.png" }
  & "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:anycpu /optimize+ /codepage:65001 `
    "/out:$dist\NecoWeb-Instalador.exe" "/win32icon:$tmp\neco.ico" "/win32manifest:$PSScriptRoot\app.manifest" `
    "/resource:$tmp\extensao.zip,extensao.zip" $sprites `
    /r:System.dll /r:System.Core.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll `
    "$PSScriptRoot\Instalador.cs" "$tmp\versao.cs"
  if ($LASTEXITCODE) { throw "O csc falhou ($LASTEXITCODE)." }
  Get-Item "$dist\NecoWeb-Instalador.exe" | Select-Object FullName, Length, @{ n = 'Versao'; e = { $_.VersionInfo.FileVersion } } | Format-List
} finally { Remove-Item $tmp -Recurse -Force }
