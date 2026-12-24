export interface UploadImageResult {
    url: string;
    displayUrl: string;
    deleteUrl: string;
    thumbUrl: string;
    width: number | null;
    height: number | null;
    size: number | null;
    provider: "imgbb";
}
