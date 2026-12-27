# 1. Cria as pastas se não existirem
New-Item -ItemType Directory -Force -Path "page", "estilo", "script" | Out-Null

# 2. Guarda os nomes dos arquivos que serão movidos (antes de mover)
$htmls = Get-ChildItem -File -Filter "*.html" | Where-Object { $_.Name -ne "index.html" } | Select-Object -ExpandProperty Name
$csss  = Get-ChildItem -File -Filter "*.css"  | Select-Object -ExpandProperty Name
$jss   = Get-ChildItem -File -Filter "*.js"   | Select-Object -ExpandProperty Name

# 3. Move os arquivos (index.html e README.md ficam na raiz)
foreach ($f in $htmls) { Move-Item -Path $f -Destination "page\$f"   -Force }
foreach ($f in $csss)  { Move-Item -Path $f -Destination "estilo\$f" -Force }
foreach ($f in $jss)   { Move-Item -Path $f -Destination "script\$f" -Force }

# 4. Atualiza os caminhos dentro do index.html (está na raiz)
$indexContent = Get-Content "index.html" -Raw -Encoding UTF8
foreach ($f in $csss)  { $indexContent = $indexContent -replace "(?<=href=[""'])$([regex]::Escape($f))", "estilo/$f" }
foreach ($f in $jss)   { $indexContent = $indexContent -replace "(?<=src=[""'])$([regex]::Escape($f))",  "script/$f" }
foreach ($f in $htmls) { $indexContent = $indexContent -replace "(?<=href=[""'])$([regex]::Escape($f))", "page/$f" }
Set-Content "index.html" -Value $indexContent -Encoding UTF8

# 5. Atualiza os caminhos dentro dos arquivos em page/*.html (um nível abaixo da raiz)
Get-ChildItem "page" -Filter "*.html" | ForEach-Object {
    $c = Get-Content $_.FullName -Raw -Encoding UTF8

    # CSS e JS sobem uma pasta
    foreach ($f in $csss) { $c = $c -replace "(?<=href=[""'])$([regex]::Escape($f))", "../estilo/$f" }
    foreach ($f in $jss)  { $c = $c -replace "(?<=src=[""'])$([regex]::Escape($f))",  "../script/$f" }

    # Links para index.html, midia/ e todo/ sobem uma pasta
    $c = $c -replace "(?<=href=[""'])index\.html", "../index.html"
    $c = $c -replace "(?<=(src|href)=[""'])midia/", "../midia/"
    $c = $c -replace "(?<=(src|href)=[""'])todo/",  "../todo/"

    Set-Content $_.FullName -Value $c -Encoding UTF8
}

# 6. Atualiza redirecionamentos de index.html dentro dos JS (se rodarem em page/*.html)
Get-ChildItem "script" -Filter "*.js" | ForEach-Object {
    $c = Get-Content $_.FullName -Raw -Encoding UTF8
    $c = $c -replace "(['""])index\.html(['""])", '$1../index.html$2'
    Set-Content $_.FullName -Value $c -Encoding UTF8
}

Write-Host "Organização concluída!" -ForegroundColor Green