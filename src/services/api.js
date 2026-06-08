import axios from 'axios';

const BASE_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en';

export const fetchWordDefinition = async (word) => {
  const trimmed = word.trim().toLowerCase();
  const response = await axios.get(`${BASE_URL}/${encodeURIComponent(trimmed)}`);
  return response.data;
};
