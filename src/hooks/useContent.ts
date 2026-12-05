import { useContentStore } from "@/store/ContentStore";

export function useContent() {
    return useContentStore();
}