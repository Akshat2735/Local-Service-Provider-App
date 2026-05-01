export function getProviderResponse(message, provider) {
  const normalizedMessage = message.toLowerCase();
  const hourlyRate = provider?.pricePerHour || provider?.price || 0;

  if (normalizedMessage.includes('price') || normalizedMessage.includes('cost')) {
    return `My rate is Rs. ${hourlyRate} per hour.`;
  }

  if (normalizedMessage.includes('availability')) {
    return 'I am available today from 9 AM to 6 PM.';
  }

  if (normalizedMessage.includes('time') || normalizedMessage.includes('duration')) {
    return 'Usually I complete work in 2-3 hours.';
  }

  if (normalizedMessage.includes('location') || normalizedMessage.includes('area')) {
    return 'I serve within 10 km of your area.';
  }

  return 'Sure, tell me how I can help.';
}
