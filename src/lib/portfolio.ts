import { queryOptions } from '@tanstack/react-query';
import { getPortfolio, getPortfolioItem } from './portfolio.functions';
export const portfolioOptions=(category='',page=1)=>queryOptions({queryKey:['portfolio',category,page],queryFn:()=>getPortfolio({data:{category,page}}),staleTime:60000});
export const itemOptions=(id:string)=>queryOptions({queryKey:['portfolio-item',id],queryFn:()=>getPortfolioItem({data:{id}}),staleTime:60000});
