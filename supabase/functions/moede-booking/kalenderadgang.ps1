# Kalenderadgang til moede-booking (Joachim 09-12-2026: "1 teams", admin consent "5 ok").
# RBAC for Applications: appen "Claude MCP - Send Mail" faar Calendars.ReadWrite KUN paa moede@, js@ og kontakt@.
# Koeres af en Exchange-admin: pwsh -NoProfile -File kalenderadgang.ps1, og log ind med koden paa microsoft.com/devicelogin
# inden for 15 minutter. 09-12-2026 udloeb koden, saa adgangen blev aldrig givet: moede-booking {action:"status"} svarede
# 403 paa alle tre kalendere, og bookingen var skjult for kunderne (fundet 17-12-2026). Kontrol bagefter: {action:"status"}
# skal give 200 paa moede@, js@ og kontakt@ og getSchedule "ok". Scriptet kan koeres igen: det springer det over, der findes.
# Koert 17-12-2026 (Joachim: "ja"): trin 1-3 oprettet, status 200 paa alle tre med det samme.
$ErrorActionPreference = 'Stop'
$AppId = '05d423ce-e27f-4a76-bb4a-dbacf767024a'
$SpId = '4aed3351-3dcd-4971-b0d5-c389b088cfb7'
$Postkasser = 'moede@neminventar.dk', 'js@neminventar.dk', 'kontakt@neminventar.dk'
$ScopeNavn = 'Moede-booking kalendere'
$TildelingNavn = 'Moede-booking Calendars.ReadWrite'

Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -Device -ShowBanner:$false
Write-Output 'TRIN forbundet'

Write-Output 'TRIN 0 eksisterende ApplicationAccessPolicy for appen:'
Get-ApplicationAccessPolicy | Where-Object { $_.AppId -eq $AppId } | Format-List ScopeName, AccessRight, Description | Out-String | Write-Output

$sp = $null
try { $sp = Get-ServicePrincipal -Identity $AppId } catch { }
if (-not $sp) { $sp = New-ServicePrincipal -AppId $AppId -ObjectId $SpId -DisplayName 'Claude MCP - Send Mail' }
Write-Output "TRIN 1 service principal: $($sp.DisplayName) $($sp.AppId)"

$adr = $Postkasser | ForEach-Object { (Get-Mailbox -Identity $_).PrimarySmtpAddress.ToString() }
$filter = ($adr | ForEach-Object { "PrimarySmtpAddress -eq '$_'" }) -join ' -or '
$scope = $null
try { $scope = Get-ManagementScope -Identity $ScopeNavn } catch { }
if (-not $scope) { $scope = New-ManagementScope -Name $ScopeNavn -RecipientRestrictionFilter $filter }
Write-Output "TRIN 2 scope: $($scope.Name) = $($scope.RecipientFilter)"

$tildeling = $null
try { $tildeling = Get-ManagementRoleAssignment -Identity $TildelingNavn } catch { }
if (-not $tildeling) { $tildeling = New-ManagementRoleAssignment -Name $TildelingNavn -App $SpId -Role 'Application Calendars.ReadWrite' -CustomResourceScope $ScopeNavn }
Write-Output "TRIN 3 tildeling: $($tildeling.Name) rolle=$($tildeling.Role) scope=$($tildeling.CustomResourceScope)"

# TRIN 4 udgaar: AutoAccept kan kun slaas til paa ressourcepostkasser, og moede@ er en delt postkasse (fejlede 17-12-2026).
# Det er ikke noedvendigt: moede@ er kun valgfri deltager, saa moederne staar i faelleskalenderen alligevel.

Write-Output 'TRIN 5 test (InScope skal vaere True for de tre og False for faktura@):'
foreach ($p in $Postkasser + 'faktura@neminventar.dk') {
  Test-ServicePrincipalAuthorization -Identity $AppId -Resource $p | Where-Object { $_.RoleName -like '*Calendars*' } |
    ForEach-Object { Write-Output ("  {0}: {1} InScope={2}" -f $p, $_.RoleName, $_.InScope) }
}
Disconnect-ExchangeOnline -Confirm:$false
Write-Output 'TRIN faerdig'
