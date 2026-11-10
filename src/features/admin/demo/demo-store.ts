import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

import {
  createDemoData,
  type DemoOffer,
  type DemoPrice,
  type DemoProduct,
  type DemoProperty,
  type DemoPropertyValue,
  type DemoResource,
} from "./demo-data";

type Editable = {
  products: DemoProduct[];
  properties: DemoProperty[];
  propertyValues: DemoPropertyValue[];
  prices: DemoPrice[];
  offers: DemoOffer[];
  resources: DemoResource[];
};

type DemoState = Hydratable &
  Editable & {
    addProduct: (product: Omit<DemoProduct, "id" | "createdAt" | "active">) => DemoProduct;
    updateProduct: (id: string, change: Partial<Omit<DemoProduct, "id">>) => void;
    /** Removes a product with nothing attached; returns false when offers or prices use it. */
    removeProduct: (id: string) => boolean;
    addProperty: (property: Omit<DemoProperty, "id">) => DemoProperty;
    removeProperty: (id: string) => void;
    addPropertyValue: (value: Omit<DemoPropertyValue, "id">) => DemoPropertyValue | null;
    removePropertyValue: (id: string) => void;
    addPrice: (price: Omit<DemoPrice, "id">) => void;
    removePrice: (id: string) => void;
    addOffer: (
      offer: Omit<DemoOffer, "id" | "reference" | "views" | "inquiries" | "createdAt">,
    ) => DemoOffer;
    setOfferStatus: (id: string, status: DemoOffer["status"]) => void;
    removeOffer: (id: string) => void;
    saveResource: (
      resource: Omit<DemoResource, "id" | "createdAt"> & { id?: string },
    ) => DemoResource;
    removeResource: (id: string) => void;
    /** Back to the generated demo data. */
    resetDemo: () => void;
  };

const fresh = (): Editable => {
  const { products, properties, propertyValues, prices, offers, resources } = createDemoData();
  return { products, properties, propertyValues, prices, offers, resources };
};

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "item";

const uniqueId = (base: string, taken: { id: string }[]) => {
  let id = base;
  for (let n = 2; taken.some((item) => item.id === id); n += 1) id = `${base}-${n}`;
  return id;
};

/**
 * The admin console's demo data, saved in this browser only. Screens that are
 * not yet connected to the API read and change it here.
 */
export const useDemoStore = registerPersistedStore(
  create<DemoState>()(
    persist(
      (set, get) => ({
        ...fresh(),
        hydrated: false,

        addProduct: (input) => {
          const product: DemoProduct = {
            ...input,
            id: uniqueId(slug(input.name), get().products),
            active: true,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          set(({ products }) => ({ products: [...products, product] }));
          return product;
        },
        updateProduct: (id, change) =>
          set(({ products }) => ({
            products: products.map((product) =>
              product.id === id ? { ...product, ...change } : product,
            ),
          })),
        removeProduct: (id) => {
          const { offers, prices } = get();
          if (
            offers.some((offer) => offer.productId === id) ||
            prices.some((price) => price.productId === id)
          )
            return false;
          set(({ products, properties }) => {
            const removed = new Set(properties.filter((p) => p.productId === id).map((p) => p.id));
            return {
              products: products.filter((product) => product.id !== id),
              properties: properties.filter((property) => !removed.has(property.id)),
              propertyValues: get().propertyValues.filter(
                (value) => !removed.has(value.propertyId),
              ),
            };
          });
          return true;
        },

        addProperty: (input) => {
          const property: DemoProperty = {
            ...input,
            id: uniqueId(`prop-${input.categoryId}-${slug(input.name)}`, get().properties),
          };
          set(({ properties }) => ({ properties: [...properties, property] }));
          return property;
        },
        removeProperty: (id) =>
          set(({ properties, propertyValues }) => ({
            properties: properties.filter((property) => property.id !== id),
            propertyValues: propertyValues.filter((value) => value.propertyId !== id),
          })),

        addPropertyValue: (input) => {
          const { propertyValues } = get();
          const duplicate = propertyValues.some(
            (value) =>
              value.propertyId === input.propertyId &&
              value.value.toLowerCase() === input.value.trim().toLowerCase(),
          );
          if (duplicate) return null;
          const value: DemoPropertyValue = {
            ...input,
            value: input.value.trim(),
            id: uniqueId(`${input.propertyId}-${slug(input.value)}`, propertyValues),
          };
          set({ propertyValues: [...propertyValues, value] });
          return value;
        },
        removePropertyValue: (id) =>
          set(({ propertyValues }) => ({
            propertyValues: propertyValues.filter((value) => value.id !== id),
          })),

        addPrice: (input) =>
          set(({ prices }) => ({
            prices: [
              ...prices,
              { ...input, id: uniqueId(`price-${input.productId}-${Date.now()}`, prices) },
            ],
          })),
        removePrice: (id) =>
          set(({ prices }) => ({ prices: prices.filter((price) => price.id !== id) })),

        addOffer: (input) => {
          const { offers } = get();
          const number = 1000 + offers.length + 1;
          const offer: DemoOffer = {
            ...input,
            id: uniqueId(`offer-${number}`, offers),
            reference: `ANK-${input.intent === "sell" ? "OFR" : "INQ"}-${number}`,
            views: 0,
            inquiries: 0,
            createdAt: new Date().toISOString(),
          };
          set({ offers: [offer, ...offers] });
          return offer;
        },
        setOfferStatus: (id, status) =>
          set(({ offers }) => ({
            offers: offers.map((offer) => (offer.id === id ? { ...offer, status } : offer)),
          })),
        removeOffer: (id) =>
          set(({ offers }) => ({ offers: offers.filter((offer) => offer.id !== id) })),

        saveResource: (input) => {
          const { resources } = get();
          const existing = input.id
            ? resources.find((resource) => resource.id === input.id)
            : undefined;
          const resource: DemoResource = {
            ...input,
            id: existing?.id ?? uniqueId(`res-${slug(input.title)}`, resources),
            createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
          };
          set({
            resources: existing
              ? resources.map((item) => (item.id === resource.id ? resource : item))
              : [resource, ...resources],
          });
          return resource;
        },
        removeResource: (id) =>
          set(({ resources }) => ({
            resources: resources.filter((resource) => resource.id !== id),
          })),

        resetDemo: () => set(fresh()),
      }),
      {
        name: "ankuaru-admin-demo",
        version: 1,
        storage: browserStorage<Editable>(),
        partialize: ({ products, properties, propertyValues, prices, offers, resources }) => ({
          products,
          properties,
          propertyValues,
          prices,
          offers,
          resources,
        }),
        skipHydration: true,
        onRehydrateStorage: () => () => useDemoStore.setState({ hydrated: true }),
      },
    ),
  ),
);
