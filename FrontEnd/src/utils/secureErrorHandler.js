/**
 * Error handling helper matching CapstoneSysClient pattern
 */
export const suppressNetworkErrors = () => {
  if (import.meta.env.MODE === 'production') {
    window.addEventListener('unhandledrejection', (event) => {
      if (event.reason && (event.reason.name === 'NetworkError' || event.reason.message?.includes('Network Error'))) {
        event.preventDefault();
      }
    });
  }
};

export const handleApiError = (error) => {
  if (error.response) {
    return error.response.data?.message || `Error ${error.response.status}: Request failed`;
  } else if (error.request) {
    return 'Unable to reach the backend server. Please check your connection.';
  } else {
    return error.message || 'An unexpected error occurred.';
  }
};
