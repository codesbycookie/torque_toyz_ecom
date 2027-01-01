import { getRequest, postRequest, putRequest, deleteRequest, patchRequest, downloadFile, previewFile } from "./api.service"; 


export const apiRequest = async (methodOrConfig, url, options = {}) => {
  let method = methodOrConfig;
  let finalUrl = url;
  let finalOptions = options;

  if (methodOrConfig && typeof methodOrConfig === "object" && !url) {
    method = methodOrConfig.method;
    finalUrl = methodOrConfig.url;
    finalOptions = methodOrConfig;
  }

  const { data, params, headers, signal } = finalOptions;
  if (!method || typeof method !== "string") {
    throw new Error(`Invalid method provided to apiRequest: ${method}`);
  }
  const lower = method.toLowerCase();

  switch (lower) {
    case "get":
      return await getRequest(finalUrl, params, headers, signal);
    case "post":
      return await postRequest(finalUrl, data, headers, signal);
    case "put":
      return await putRequest(finalUrl, data, headers, signal);
    case "patch":
      return await patchRequest(finalUrl, data, headers, signal); 
    case "delete":
      return await deleteRequest(finalUrl, params, headers, signal);
    case "download":
      return await downloadFile(finalUrl, params, headers, signal);
    case "preview":
      return await previewFile(finalUrl, params, headers, signal);
    default:
      throw new Error(`Unsupported method: ${method}`);
  }
};


