$base = "http://localhost:5000/api"
$pass = 0
$fail = 0

function Check($name, $condition) {
    if ($condition) {
        Write-Output "PASS: $name"
        $script:pass++
    } else {
        Write-Output "FAIL: $name"
        $script:fail++
    }
}

function Call($method, $url, $body, $token) {
    $headers = @{}
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    if ($body) { $headers["Content-Type"] = "application/json" }
    try {
        if ($body) {
            $resp = Invoke-WebRequest -Uri $url -Method $method -Headers $headers -Body $body -UseBasicParsing
        } else {
            $resp = Invoke-WebRequest -Uri $url -Method $method -Headers $headers -UseBasicParsing
        }
        $bodyObj = $null
        try { $bodyObj = $resp.Content | ConvertFrom-Json } catch {}
        return @{ status = [int]$resp.StatusCode; body = $bodyObj }
    } catch {
        $status = 0
        $bodyObj = $null
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            $content = $reader.ReadToEnd()
            try { $bodyObj = $content | ConvertFrom-Json } catch {}
        }
        return @{ status = $status; body = $bodyObj }
    }
}

$suffix = Get-Random
$ownerEmail = "owner$suffix@e2e.com"
$memberEmail = "member$suffix@e2e.com"
$outsiderEmail = "outsider$suffix@e2e.com"

$r1 = Call POST "$base/auth/register" (@{ name = "Owner"; email = $ownerEmail; password = "password123" } | ConvertTo-Json) $null
Check "Register owner" ($r1.status -eq 201)
$ownerToken = $r1.body.data.token
$ownerId = $r1.body.data.user._id

$r2 = Call POST "$base/auth/register" (@{ name = "Member"; email = $memberEmail; password = "password123" } | ConvertTo-Json) $null
Check "Register member" ($r2.status -eq 201)
$memberToken = $r2.body.data.token
$memberId = $r2.body.data.user._id

$r3 = Call POST "$base/auth/register" (@{ name = "Outsider"; email = $outsiderEmail; password = "password123" } | ConvertTo-Json) $null
Check "Register outsider" ($r3.status -eq 201)
$outsiderToken = $r3.body.data.token

$r4 = Call POST "$base/auth/login" (@{ email = $ownerEmail; password = "password123" } | ConvertTo-Json) $null
Check "Login owner" ($r4.status -eq 200)

$r5 = Call GET "$base/users/me" $null $ownerToken
Check "Get own profile" ($r5.status -eq 200 -and $r5.body.data.user.email -eq $ownerEmail)

$r6 = Call POST "$base/teams" (@{ name = "E2E Team"; description = "Test team" } | ConvertTo-Json) $ownerToken
Check "Create team" ($r6.status -eq 201)
$teamId = $r6.body.data.team._id

$r7 = Call POST "$base/teams/$teamId/members" (@{ userId = $memberId } | ConvertTo-Json) $ownerToken
Check "Add member to team" ($r7.status -eq 200)

$r8 = Call GET "$base/teams/$teamId" $null $outsiderToken
Check "Outsider denied team access (403)" ($r8.status -eq 403)

$r9 = Call POST "$base/teams/$teamId/tasks" (@{ title = "E2E Task"; description = "bug fix needed"; status = "open" } | ConvertTo-Json) $ownerToken
Check "Create task" ($r9.status -eq 201)
$taskId = $r9.body.data.task._id

$r10 = Call GET "$base/teams/$teamId/tasks?status=open" $null $memberToken
Check "List/filter tasks" ($r10.status -eq 200 -and $r10.body.data.total -eq 1)

$r11 = Call GET "$base/teams/$teamId/tasks?search=bug" $null $memberToken
Check "Search tasks" ($r11.status -eq 200 -and $r11.body.data.total -eq 1)

$r12 = Call PATCH "$base/tasks/$taskId" (@{ assignee = $memberId } | ConvertTo-Json) $ownerToken
Check "Assign task to member" ($r12.status -eq 200 -and $r12.body.data.task.assignee -eq $memberId)

$r13 = Call GET "$base/users/me/tasks" $null $memberToken
Check "Member sees assigned task" ($r13.status -eq 200 -and $r13.body.data.tasks.Count -eq 1)

$r14 = Call PATCH "$base/tasks/$taskId" (@{ status = "in-progress" } | ConvertTo-Json) $memberToken
Check "Update task status" ($r14.status -eq 200 -and $r14.body.data.task.status -eq "in-progress")

$r15 = Call POST "$base/tasks/$taskId/comments" (@{ text = "Working on it" } | ConvertTo-Json) $memberToken
Check "Add comment" ($r15.status -eq 201)
$commentId = $r15.body.data.comment._id

$r16 = Call GET "$base/tasks/$taskId/comments" $null $ownerToken
Check "List comments" ($r16.status -eq 200 -and $r16.body.data.comments.Count -eq 1)

$r17 = Call DELETE "$base/comments/$commentId" $null $ownerToken
Check "Non-author denied comment delete (403)" ($r17.status -eq 403)

$r18 = Call GET "$base/tasks/$taskId" $null $outsiderToken
Check "Outsider denied task access (403)" ($r18.status -eq 403)

$r19 = Call POST "$base/auth/register" (@{ name = ""; email = "bad"; password = "123" } | ConvertTo-Json) $null
Check "Invalid registration rejected (400)" ($r19.status -eq 400)

$r20 = Call DELETE "$base/teams/$teamId/members/$memberId" $null $ownerToken
Check "Remove member from team" ($r20.status -eq 200)

$r21 = Call GET "$base/tasks/$taskId" $null $memberToken
Check "Removed member loses task access (403)" ($r21.status -eq 403)

$r22 = Call DELETE "$base/tasks/$taskId" $null $ownerToken
Check "Delete task" ($r22.status -eq 200)

Write-Output ""
Write-Output "=================================="
Write-Output "RESULTS: $pass passed, $fail failed"
Write-Output "=================================="
