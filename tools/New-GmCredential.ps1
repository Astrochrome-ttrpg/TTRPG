$ErrorActionPreference = 'Stop'

function Read-GmPassword($PromptText) {
    $enteredPassword = Read-Host -Prompt $PromptText -AsSecureString
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($enteredPassword)
    try {
        [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
        $enteredPassword.Dispose()
    }
}

$workingFolder = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) ('Astrochrome-GM-' + [guid]::NewGuid())
$dependencyFolder = Join-Path $workingFolder 'bcrypt-tools'
New-Item -ItemType Directory -Path $workingFolder | Out-Null

try {
    & npm.cmd install --prefix $dependencyFolder --ignore-scripts --no-package-lock --no-save --no-audit --no-fund 'bcryptjs@3.0.3' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not load the password hashing tool.' }

    $password = Read-GmPassword 'Enter your new GM password'
    $confirmation = Read-GmPassword 'Confirm your GM password'
    if (-not [string]::Equals($password, $confirmation, [StringComparison]::Ordinal)) {
        throw 'The passwords did not match. Run the script again.'
    }
    $byteLength = [Text.Encoding]::UTF8.GetByteCount($password)
    if ($byteLength -lt 1 -or $byteLength -gt 72 -or $password.Contains([char]0)) {
        throw 'The password must contain 1 to 72 UTF-8 bytes and no NUL characters.'
    }

    $hashProgram = @'
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const bcrypt = require(join(process.argv[1], 'node_modules', 'bcryptjs'));
const password = Buffer.from(readFileSync(0, 'ascii').trim(), 'base64').toString('utf8');
// PostgreSQL pgcrypto's Blowfish verifier expects the $2a$ bcrypt format.
const salt = bcrypt.genSaltSync(12).replace(/^\$2b\$/, () => '$2a$');
process.stdout.write(bcrypt.hashSync(password, salt));
'@
    $passwordBytes = [Text.Encoding]::UTF8.GetBytes($password)
    try {
        # Pipe ASCII to avoid the legacy Windows PowerShell native encoding converting Unicode characters.
        $passwordHash = [Convert]::ToBase64String($passwordBytes) | & node -e $hashProgram $dependencyFolder
        if ($LASTEXITCODE -ne 0 -or $passwordHash -cnotmatch '^\$2a\$12\$[./A-Za-z0-9]{53}$') {
            throw 'Could not create a valid GM password hash.'
        }
    } finally {
        [Array]::Clear($passwordBytes, 0, $passwordBytes.Length)
        $password = $null
        $confirmation = $null
    }

    $sqlPath = Join-Path $workingFolder 'gm-credential.sql'
    @"
insert into astrochrome_private.credentials (login_id, password_hash)
values ('gm', '$passwordHash')
on conflict (login_id) do nothing
returning login_id;
"@ | Set-Content -LiteralPath $sqlPath -Encoding ASCII
    Write-Output $sqlPath
} finally {
    if (Test-Path -LiteralPath $dependencyFolder -PathType Container) {
        $resolved = (Resolve-Path -LiteralPath $dependencyFolder).Path
        if ($resolved -eq $dependencyFolder -and (Split-Path -Parent $resolved) -eq $workingFolder) {
            Remove-Item -LiteralPath $resolved -Recurse -Force
        }
    }
}
