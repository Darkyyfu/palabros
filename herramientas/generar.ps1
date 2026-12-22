# Uso: .\generar.ps1 -Fuente <carpeta con es_*.aff, es_*.dic y es_full.txt>
#   es_*.aff / es_*.dic : https://github.com/LibreOffice/dictionaries/tree/master/es
#   es_full.txt         : https://github.com/hermitdave/FrequencyWords/tree/master/content/2018/es
param([Parameter(Mandatory)][string]$Fuente)
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$codigo = [IO.File]::ReadAllText("$PSScriptRoot\generar.cs", [Text.Encoding]::UTF8)
Add-Type -TypeDefinition $codigo -ReferencedAssemblies System.Core
[Generador]::Generar($Fuente, [IO.Path]::GetFullPath("$PSScriptRoot\..\datos"), $PSScriptRoot, @(500, 900, 1000, 1000, 1000), 20)

