// Shared by the static-site and source-export checks. An extra build or
// private review folder can contain draft screens, local addresses and logs.
export function privateReview(file) {
  const path = file.replaceAll('\\', '/');
  return /(^|\/)(?:review(?:s|-[^/]*)?|[^/]+-review(?:-[^/]*)?|dist(?:-[^/]*)?)\//i.test(path) ||
    /(^|\/)(?:changes\.patch|[^/]*review[^/]*\.zip)$/i.test(path);
}
