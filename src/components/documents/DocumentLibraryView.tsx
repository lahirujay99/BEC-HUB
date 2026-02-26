'use client'

import { useState, useMemo } from 'react'
import { DocLibraryDocument, DocLibraryCategory } from "@/types/doc-library"
import { UploadTemplateDialog } from "./UploadTemplateDialog"
import { CategoryManager } from "./CategoryManager"
import { DocumentCard } from "./DocumentCard"
import { DocumentTable } from "./DocumentTable"
import { Search, Filter, LayoutGrid, List } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Button } from '@/components/ui/button' // Added this import as it's used in the empty state

interface DocumentLibraryViewProps {
    initialDocuments: DocLibraryDocument[]
    categories: DocLibraryCategory[]
    isEditor: boolean
}

const FILE_TYPES_FILTER = [
    { id: 'all', label: 'All Files' },
    { id: 'pdf', label: 'PDF' },
    { id: 'word', label: 'Word (DOC/DOCX)' },
    { id: 'excel', label: 'Excel (XLS/XLSX)' },
    { id: 'image', label: 'Images' },
]

export function DocumentLibraryView({ initialDocuments, categories, isEditor }: DocumentLibraryViewProps) {
    const [searchQuery, setSearchQuery] = useState('')
    const [activeCategory, setActiveCategory] = useState<string | null>(null)
    const [activeType, setActiveType] = useState('all')
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

    const filteredDocs = useMemo(() => {
        return initialDocuments.filter((doc) => {
            // 1. Search Query
            const query = searchQuery.toLowerCase()
            const matchesSearch = !query ||
                doc.name.toLowerCase().includes(query) ||
                (doc.description || '').toLowerCase().includes(query) ||
                doc.tags.some(tag => tag.toLowerCase().includes(query))

            // 2. Category
            const matchesCategory = !activeCategory || doc.category_id === activeCategory

            // 3. File Type
            let matchesType = true
            if (activeType !== 'all') {
                const ext = doc.file_extension.toLowerCase()
                switch (activeType) {
                    case 'pdf': matchesType = ext === 'pdf'; break;
                    case 'word': matchesType = ['doc', 'docx'].includes(ext); break;
                    case 'excel': matchesType = ['xls', 'xlsx'].includes(ext); break;
                    case 'image': matchesType = ['png', 'jpg', 'jpeg'].includes(ext); break;
                }
            }

            return matchesSearch && matchesCategory && matchesType
        })
    }, [initialDocuments, searchQuery, activeCategory, activeType])

    return (
        <div className="space-y-6">

            {/* TOOLBAR */}
            <div className="flex flex-col gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">

                    {/* Search */}
                    <div className="relative w-full md:max-w-md">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search templates, tags, or descriptions..."
                            className="pl-9 bg-slate-50 border-transparent focus:bg-white transition-colors"
                        />
                    </div>

                    <div className="flex items-center gap-3 w-full md:w-auto justify-between">
                        {/* View Toggle */}
                        <div className="flex bg-slate-100 p-1 rounded-lg">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={cn("p-1.5 rounded-md transition", viewMode === 'grid' ? "bg-white shadow-sm" : "text-slate-500 hover:text-slate-700")}
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={cn("p-1.5 rounded-md transition", viewMode === 'list' ? "bg-white shadow-sm" : "text-slate-500 hover:text-slate-700")}
                            >
                                <List className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Editor Actions */}
                        {isEditor && (
                            <div className="flex items-center gap-2">
                                <CategoryManager categories={categories} />
                                <UploadTemplateDialog categories={categories} />
                            </div>
                        )}
                    </div>
                </div>

                {/* FILTERS TRAY */}
                <div className="flex flex-col md:flex-row gap-6 pt-4 border-t border-slate-100">

                    {/* File Types */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                        <Filter className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
                        {FILE_TYPES_FILTER.map(type => (
                            <button
                                key={type.id}
                                onClick={() => setActiveType(type.id)}
                                className={cn(
                                    "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
                                    activeType === type.id
                                        ? "bg-slate-800 text-white border-slate-800"
                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                )}
                            >
                                {type.label}
                            </button>
                        ))}
                    </div>

                    <div className="hidden md:block w-px bg-slate-200" /> {/* Divider */}

                    {/* Categories */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide flex-1">
                        <button
                            onClick={() => setActiveCategory(null)}
                            className={cn(
                                "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
                                activeCategory === null
                                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                            )}
                        >
                            All Categories
                        </button>
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setActiveCategory(cat.id)}
                                className={cn(
                                    "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
                                    activeCategory === cat.id
                                        ? `bg-${cat.color}-50 text-${cat.color}-700 border-${cat.color}-200`
                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                )}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* DOCUMENT GRID OR TABLE */}
            {filteredDocs.length > 0 ? (
                viewMode === 'grid' ? (
                    <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredDocs.map(doc => (
                            <DocumentCard
                                key={doc.id}
                                document={doc}
                                isEditor={isEditor}
                                categories={categories}
                            />
                        ))}
                    </div>
                ) : (
                    <DocumentTable
                        data={filteredDocs}
                        categories={categories}
                        isEditor={isEditor}
                    />
                )
            ) : (
                /* EMPTY STATE */
                <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-white">
                    <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Search className="h-8 w-8 text-slate-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 mb-1">No templates found</h3>
                    <p className="text-slate-500 max-w-sm mx-auto mb-6">
                        {initialDocuments.length === 0
                            ? "The company document library is currently empty."
                            : "We couldn't find any documents matching your current filters."}
                    </p>
                    {isEditor && initialDocuments.length === 0 && (
                        <UploadTemplateDialog categories={categories} />
                    )}
                    {initialDocuments.length > 0 && (
                        <Button variant="outline" onClick={() => {
                            setSearchQuery('')
                            setActiveCategory(null)
                            setActiveType('all')
                        }}>
                            Clear all filters
                        </Button>
                    )}
                </div>
            )}
        </div>
    )
}
