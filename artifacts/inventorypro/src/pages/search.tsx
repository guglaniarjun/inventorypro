import React from "react";
import { useGlobalSearch, getGlobalSearchQueryKey } from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Search as SearchIcon, Package, Box, Building2, MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Search() {
  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading } = useGlobalSearch({
    q: debouncedQuery,
    limit: 50,
  }, {
    query: {
      enabled: debouncedQuery.length > 2,
      queryKey: getGlobalSearchQueryKey({ q: debouncedQuery, limit: 50 })
    }
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'item': return <Package className="w-5 h-5 text-primary" />;
      case 'asset': return <Box className="w-5 h-5 text-chart-2" />;
      case 'department': return <Building2 className="w-5 h-5 text-chart-3" />;
      case 'location': return <MapPin className="w-5 h-5 text-chart-4" />;
      default: return <SearchIcon className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getLink = (item: any) => {
    switch (item.type) {
      case 'item': return `/inventory/items/${item.id}`;
      case 'asset': return `/assets/${item.id}`;
      case 'department': return `/departments/${item.id}`;
      case 'location': return `/locations`;
      default: return "#";
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Global Search</h1>
        <div className="relative">
          <SearchIcon className="absolute left-3 top-3 h-6 w-6 text-muted-foreground" />
          <Input 
            autoFocus
            className="pl-12 h-12 text-lg" 
            placeholder="Search items, assets, departments..." 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-4">
        {!debouncedQuery || debouncedQuery.length <= 2 ? (
          <div className="text-center p-12 text-muted-foreground">
            <SearchIcon className="mx-auto h-12 w-12 opacity-20 mb-4" />
            <p>Type at least 3 characters to search</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-20 w-full" />)}
          </div>
        ) : data?.results.length === 0 ? (
          <div className="text-center p-12 text-muted-foreground">
            <p>No results found for "{debouncedQuery}"</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{data?.total} results found</p>
            {data?.results.map((result) => (
              <Link key={`${result.type}-${result.id}`} href={getLink(result)}>
                <Card className="hover:bg-muted/30 transition-colors cursor-pointer border-l-4" style={{ 
                  borderLeftColor: 
                    result.type === 'item' ? 'hsl(var(--primary))' : 
                    result.type === 'asset' ? 'hsl(var(--chart-2))' : 
                    result.type === 'department' ? 'hsl(var(--chart-3))' : 'hsl(var(--chart-4))'
                }}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="p-2 bg-muted rounded-md shrink-0">
                      {getIcon(result.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h3 className="font-semibold text-lg truncate pr-4">{result.name}</h3>
                        <Badge variant="outline" className="capitalize shrink-0">{result.type}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                        {result.code && <span className="font-mono text-xs bg-muted px-1.5 rounded">{result.code}</span>}
                        {result.department && <span className="truncate">{result.department}</span>}
                        {result.location && <span className="truncate flex items-center gap-1"><MapPin className="w-3 h-3"/> {result.location}</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
