# Preserve UTF-8 detection when the generated page is opened directly from disk.
page <- file.path("_site", "index.html")
html <- readLines(page, encoding="UTF-8", warn=FALSE)
if (!any(grepl("<meta charset", html, fixed=TRUE))) {
  html <- sub("<head>", '<head><meta charset="utf-8">', html, fixed=TRUE)
}
if (!grepl("<!doctype html>", html[1], ignore.case=TRUE)) {
  html <- c("<!doctype html>", html)
}
writeLines(enc2utf8(html), page, useBytes=TRUE)
