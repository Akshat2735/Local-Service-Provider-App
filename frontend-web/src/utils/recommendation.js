export function recommendProviders(user, providers) {
  const preferredService = user?.lastBookedService || '';

  return [...providers]
    .sort((firstProvider, secondProvider) => {
      const firstPreferenceBoost =
        preferredService &&
        firstProvider.serviceType?.toLowerCase() === preferredService.toLowerCase()
          ? 1
          : 0;
      const secondPreferenceBoost =
        preferredService &&
        secondProvider.serviceType?.toLowerCase() === preferredService.toLowerCase()
          ? 1
          : 0;

      if (firstPreferenceBoost !== secondPreferenceBoost) {
        return secondPreferenceBoost - firstPreferenceBoost;
      }

      if (firstProvider.rating !== secondProvider.rating) {
        return secondProvider.rating - firstProvider.rating;
      }

      if (firstProvider.priceValue !== secondProvider.priceValue) {
        return firstProvider.priceValue - secondProvider.priceValue;
      }

      return firstProvider.distance - secondProvider.distance;
    })
    .slice(0, 3);
}
