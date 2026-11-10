import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createAttribute,
  createAttributeValue,
  createPrice,
  deleteAttribute,
  deleteAttributeValue,
  deletePrice,
  fetchAttributes,
  fetchPrices,
  type NewAttribute,
  type NewMarketPrice,
  createProduct,
  deleteProduct,
  fetchCatalog,
  fetchStaffCatalog,
  updateProduct,
  type CatalogCategory,
  type CatalogProduct,
  type NewProduct,
  type ProductChange,
} from "@/features/admin/api/catalog.api";
import { queryKeys } from "@/shared/api/query-keys";

/** A product with the category it belongs to, as staff tables list them. */
export type StaffProduct = CatalogProduct & {
  category_id: string;
  category_name: string;
  category_name_am: string | null;
};

/** Every category and product, retired ones too, from the API. */
export function useStaffCatalog() {
  const query = useQuery({ queryKey: queryKeys.staffCatalog, queryFn: fetchStaffCatalog });
  const categories: CatalogCategory[] = query.data ?? [];
  const products: StaffProduct[] = categories.flatMap((category) =>
    category.products.map((product) => ({
      ...product,
      category_id: category.id,
      category_name: category.name,
      category_name_am: category.name_am,
    })),
  );
  return { ...query, categories, products };
}

/**
 * The active catalog anyone may read: category and product names for pages
 * whose staff may not manage the catalog (e.g. moderators on Offers).
 */
export function usePublicCatalog() {
  const query = useQuery({ queryKey: queryKeys.catalog, queryFn: fetchCatalog, staleTime: 60_000 });
  const categories: CatalogCategory[] = query.data ?? [];
  return { ...query, categories };
}

/** Create, change and delete products; each refreshes the staff and public catalogs. */
export function useProductMutations() {
  const queryClient = useQueryClient();
  // The staff key starts with the public one, so this refreshes both.
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.catalog });
  return {
    create: useMutation({
      mutationFn: (input: NewProduct) => createProduct(input),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, change }: { id: string; change: ProductChange }) =>
        updateProduct(id, change),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deleteProduct(id), onSuccess: refresh }),
  };
}

/** Attributes with their values, and the actions on both. */
export function useAttributes() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.attributes, queryFn: fetchAttributes });
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.attributes });
  return {
    ...query,
    attributes: query.data ?? [],
    create: useMutation({
      mutationFn: (input: NewAttribute) => createAttribute(input),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deleteAttribute(id), onSuccess: refresh }),
    addValue: useMutation({
      mutationFn: ({
        attributeId,
        name,
        aliases,
      }: {
        attributeId: string;
        name: string;
        aliases: string[];
      }) => createAttributeValue(attributeId, { name, aliases }),
      onSuccess: refresh,
    }),
    removeValue: useMutation({
      mutationFn: (id: string) => deleteAttributeValue(id),
      onSuccess: refresh,
    }),
  };
}

/** Reference market prices, newest first, and the actions on them. */
export function usePrices() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.prices, queryFn: fetchPrices });
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.prices });
  return {
    ...query,
    prices: query.data ?? [],
    create: useMutation({
      mutationFn: (input: NewMarketPrice) => createPrice(input),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deletePrice(id), onSuccess: refresh }),
  };
}
