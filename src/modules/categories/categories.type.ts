import type { CategoryDTO } from "../../interfaces/domain.interface";

export interface CategoryWithCount extends CategoryDTO {
    serviceCount: number;
}
