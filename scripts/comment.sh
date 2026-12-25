#!/usr/bin/env bash
# Write or update the one worstuser comment on a pull request.
# Pull requests from forks get a read-only token. That is not worth a red build, so failing is quiet.
set -u
file="$1"
[ -f "$file" ] || exit 0
api="repos/$GITHUB_REPOSITORY/issues"
id=$(gh api --paginate "$api/$PR/comments" --jq '.[] | select(.user.type == "Bot" and (.body | startswith("<!-- worstuser -->"))) | .id' 2>/dev/null | head -n1)
if [ -n "$id" ]; then
  gh api -X PATCH "$api/comments/$id" -F body=@"$file" > /dev/null 2>&1 || echo "Could not update the comment (read-only token?)"
else
  gh api -X POST "$api/$PR/comments" -F body=@"$file" > /dev/null 2>&1 || echo "Could not write the comment. Does the job have 'pull-requests: write'?"
fi
exit 0
