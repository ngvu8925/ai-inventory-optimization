import fixture from '../../../configs/demo_store.json'
import { summarizeStore } from './store'

export const demoStore = fixture
export const demoSummary = summarizeStore(fixture.products, fixture.transactions, fixture.asOf)
