$files = Get-ChildItem -Path . -Recurse -Filter "*.*.js" -Exclude "node_modules", "tests"
foreach ($file in $files) {
    if ($file.FullName -match "node_modules") { continue }
    if ($file.FullName -match "tests") { continue }
    
    $newName = $file.Name -replace '\.(.+?)\.js$', { $args[0].Groups[1].Value.Substring(0,1).ToUpper() + $args[0].Groups[1].Value.Substring(1) + ".js" }
    
    # Special cases
    if ($newName -eq "AudioWorker.js") { $newName = "audioProcessingWorker.js" }
    
    if ($newName -ne $file.Name) {
        Write-Host "Renaming $($file.Name) to $newName"
        
        # Replace occurrences in all JS files
        $allJSFiles = Get-ChildItem -Path . -Recurse -Filter "*.js" | Where-Object { $_.FullName -notmatch "node_modules" }
        foreach ($jsFile in $allJSFiles) {
            $content = Get-Content $jsFile.FullName -Raw
            if ($content -match $file.Name) {
                $content = $content -replace $file.Name, $newName
                Set-Content -Path $jsFile.FullName -Value $content -NoNewline
                Write-Host "  Updated imports in $($jsFile.Name)"
            }
        }
        
        Rename-Item -Path $file.FullName -NewName $newName
    }
}
