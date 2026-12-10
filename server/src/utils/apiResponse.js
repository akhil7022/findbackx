export const apiResponse = (data, status = 200, message = null) => {
  const response = { data };
  if (message) response.message = message;
  return {
    ...response,
    status
  };
};