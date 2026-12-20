import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X, Search } from 'lucide-react';

export const MultiSelectDropdown = ({
  options = [],
  selectedValues = [],
  onChange,
  placeholder = 'Select options...',
  label,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt) => {
    const search = searchQuery.toLowerCase();
    return (
      opt.label.toLowerCase().includes(search) ||
      (opt.sublabel && opt.sublabel.toLowerCase().includes(search)) ||
      (opt.id && String(opt.id).toLowerCase().includes(search))
    );
  });

  const handleToggleOption = (id) => {
    if (selectedValues.includes(id)) {
      onChange(selectedValues.filter((val) => val !== id));
    } else {
      onChange([...selectedValues, id]);
    }
  };

  const handleSelectAll = () => {
    onChange(options.map((opt) => opt.id));
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const isAllSelected = options.length > 0 && selectedValues.length === options.length;

  const getDisplayText = () => {
    if (selectedValues.length === 0) return 'All Employees (No Filter)';
    if (isAllSelected) return 'All Employees Selected';
    if (selectedValues.length === 1) {
      const selectedObj = options.find((o) => o.id === selectedValues[0]);
      return selectedObj ? selectedObj.label : `${selectedValues.length} Selected`;
    }
    return `${selectedValues.length} Employees Selected`;
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {label && (
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full py-2.5 px-3.5 bg-slate-50 border-2 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 text-sm ${
          isOpen
            ? 'border-red-600 bg-white ring-2 ring-red-500/10'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 overflow-hidden truncate">
          <span className={`truncate font-medium ${selectedValues.length > 0 ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
            {getDisplayText()}
          </span>
          {selectedValues.length > 0 && !isAllSelected && (
            <span className="px-2 py-0.5 text-xs font-bold bg-red-100 text-red-700 rounded-md shrink-0">
              {selectedValues.length}
            </span>
          )}
        </div>
        <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-red-600' : ''}`} />
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 min-w-[240px]">
          {/* Search & Actions Header */}
          <div className="p-2 border-b border-slate-100 space-y-2 bg-slate-50/50">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search employee..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-500"
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            <div className="flex items-center justify-between px-1 text-xs">
              <button
                type="button"
                onClick={isAllSelected ? handleClearAll : handleSelectAll}
                className="font-bold text-red-600 hover:text-red-700 hover:underline"
              >
                {isAllSelected ? 'Deselect All' : 'Select All'}
              </button>
              {selectedValues.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-slate-500 hover:text-slate-800 font-medium"
                >
                  Clear ({selectedValues.length})
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">No matching employees found</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedValues.includes(opt.id);
                return (
                  <div
                    key={opt.id}
                    onClick={() => handleToggleOption(opt.id)}
                    className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-red-50 text-red-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                          isSelected
                            ? 'bg-red-600 border-red-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check size={11} strokeWidth={3} />}
                      </div>
                      <div className="truncate">
                        <p className="truncate">{opt.label}</p>
                        {opt.sublabel && <p className="text-[10px] text-slate-400 font-mono font-normal">{opt.sublabel}</p>}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelectDropdown;
