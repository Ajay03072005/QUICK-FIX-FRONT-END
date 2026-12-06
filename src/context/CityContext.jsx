import React, { createContext, useContext, useState } from 'react';

const CITY_STORAGE_KEY = 'quickfix_city';

export const SERVICE_CITIES = [
  { name: 'Coimbatore, TN', short: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Chennai, TN', short: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Bangalore, KA', short: 'Bangalore', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad, TS', short: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Thoothukudi, TN', short: 'Thoothukudi', lat: 8.7642, lng: 78.1348 },
  { name: 'Pune, MH', short: 'Pune', lat: 18.5204, lng: 73.8567 },
];

const CityContext = createContext(null);

export const CityProvider = ({ children }) => {
  const [selectedCity, setSelectedCity] = useState(() => {
    const saved = localStorage.getItem(CITY_STORAGE_KEY);
    return SERVICE_CITIES.find((c) => c.name === saved) || SERVICE_CITIES[0];
  });

  const selectCity = (cityOrName) => {
    const found =
      typeof cityOrName === 'string'
        ? SERVICE_CITIES.find((c) => c.name === cityOrName) || {
            name: cityOrName,
            short: cityOrName.split(',')[0],
            lat: selectedCity.lat,
            lng: selectedCity.lng,
          }
        : cityOrName;

    setSelectedCity(found);
    localStorage.setItem(CITY_STORAGE_KEY, found.name);
  };

  return (
    <CityContext.Provider
      value={{
        currentCity: selectedCity.name,
        cityMeta: selectedCity,
        cities: SERVICE_CITIES,
        selectCity,
      }}
    >
      {children}
    </CityContext.Provider>
  );
};

export const useCity = () => {
  const ctx = useContext(CityContext);
  if (!ctx) {
    return {
      currentCity: SERVICE_CITIES[0].name,
      cityMeta: SERVICE_CITIES[0],
      cities: SERVICE_CITIES,
      selectCity: () => {},
    };
  }
  return ctx;
};
