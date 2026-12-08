import { api } from ".";

export const getQuizResult = async (resultId: number) => {
    const response = await api.get(`/results/${resultId}`);
    return response.data;
};

