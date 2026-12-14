import { FilterConfig } from '@core/constants/dynamicfilter.constant.ts';
import { ILocation } from '@db/models/location.model.ts';

export const locationFilterConfig: FilterConfig<ILocation> = {
  searchable: ['state', 'code'],
  filterable: ['deliverable', 'free_delivery'],
  sortable: ['state', 'code', 'createdAt', 'free_delivery'],
  defaultSort: 'state',
};