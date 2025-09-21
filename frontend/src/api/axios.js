import axios from "axios";

export const Api = axios.create({
    baseURL: "https://10.50.253.109:5000/api",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});