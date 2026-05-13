'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Loader2, Plus, Package, Edit2, Trash2, Calculator } from 'lucide-react'
import type { StockInventory } from '@/lib/types'

export default function InventoryPage() {
  const [inventory, setInventory] = useState<StockInventory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editItem, setEditItem] = useState<StockInventory | null>(null)
  const [formData, setFormData] = useState({
    item_description: '',
    opening_balance: '',
    new_stock: '',
    issued_quantity: '',
    damaged_quantity: '',
  })
  const supabase = createClient()

  useEffect(() => {
    fetchInventory()
  }, [])

  const fetchInventory = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('stock_inventory')
      .select('*')
      .order('item_description')

    setInventory(data || [])
    setLoading(false)
  }

  const openAddDialog = () => {
    setEditItem(null)
    setFormData({
      item_description: '',
      opening_balance: '',
      new_stock: '',
      issued_quantity: '',
      damaged_quantity: '',
    })
    setDialogOpen(true)
  }

  const openEditDialog = (item: StockInventory) => {
    setEditItem(item)
    setFormData({
      item_description: item.item_description,
      opening_balance: item.opening_balance.toString(),
      new_stock: item.new_stock.toString(),
      issued_quantity: item.issued_quantity.toString(),
      damaged_quantity: item.damaged_quantity.toString(),
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.item_description) {
      alert('Please enter item description')
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()

    const itemData = {
      item_description: formData.item_description,
      opening_balance: parseInt(formData.opening_balance) || 0,
      new_stock: parseInt(formData.new_stock) || 0,
      issued_quantity: parseInt(formData.issued_quantity) || 0,
      damaged_quantity: parseInt(formData.damaged_quantity) || 0,
      last_updated_by: user?.id,
      updated_at: new Date().toISOString(),
    }

    if (editItem) {
      await supabase
        .from('stock_inventory')
        .update(itemData)
        .eq('id', editItem.id)
    } else {
      await supabase.from('stock_inventory').insert(itemData)
    }

    setDialogOpen(false)
    fetchInventory()
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return

    await supabase.from('stock_inventory').delete().eq('id', id)
    fetchInventory()
  }

  const calculateClosingBalance = () => {
    const opening = parseInt(formData.opening_balance) || 0
    const newStock = parseInt(formData.new_stock) || 0
    const issued = parseInt(formData.issued_quantity) || 0
    const damaged = parseInt(formData.damaged_quantity) || 0
    return opening + newStock - issued - damaged
  }

  const totalItems = inventory.length
  const totalClosing = inventory.reduce((sum, item) => sum + item.closing_balance, 0)
  const lowStockItems = inventory.filter(item => item.closing_balance < 5).length

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Stock Inventory</h1>
          <p className="text-muted-foreground">Manage sports equipment and supplies (Shared with all users)</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={openAddDialog}>
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
              <DialogDescription>
                {editItem ? 'Update stock details' : 'Enter item details to add to inventory'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="description">Item Description *</Label>
                <Input
                  id="description"
                  placeholder="e.g., Football, Cricket Bat, etc."
                  value={formData.item_description}
                  onChange={(e) => setFormData({ ...formData, item_description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="opening">Opening Balance</Label>
                  <Input
                    id="opening"
                    type="number"
                    placeholder="0"
                    value={formData.opening_balance}
                    onChange={(e) => setFormData({ ...formData, opening_balance: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new">New Stock</Label>
                  <Input
                    id="new"
                    type="number"
                    placeholder="0"
                    value={formData.new_stock}
                    onChange={(e) => setFormData({ ...formData, new_stock: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="issued">Issued Quantity</Label>
                  <Input
                    id="issued"
                    type="number"
                    placeholder="0"
                    value={formData.issued_quantity}
                    onChange={(e) => setFormData({ ...formData, issued_quantity: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="damaged">Damaged Quantity</Label>
                  <Input
                    id="damaged"
                    type="number"
                    placeholder="0"
                    value={formData.damaged_quantity}
                    onChange={(e) => setFormData({ ...formData, damaged_quantity: e.target.value })}
                  />
                </div>
              </div>
              
              {/* Closing Balance Preview */}
              <div className="p-4 bg-secondary rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Closing Balance</span>
                  </div>
                  <span className="text-xl font-bold">{calculateClosingBalance()}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Formula: Opening + New - Issued - Damaged
                </p>
              </div>

              <Button onClick={handleSave} className="w-full" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {editItem ? 'Update Item' : 'Add Item'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold">{totalItems}</p>
            <p className="text-sm text-muted-foreground">Total Items</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-bold text-primary">{totalClosing}</p>
            <p className="text-sm text-muted-foreground">Total Stock</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-bold text-destructive">{lowStockItems}</p>
            <p className="text-sm text-muted-foreground">Low Stock</p>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Inventory List</CardTitle>
          <CardDescription>All sports equipment and supplies</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : inventory.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No Items Found</h3>
              <p className="text-muted-foreground">Add your first inventory item to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Desktop Header */}
              <div className="hidden md:grid md:grid-cols-7 gap-4 p-3 bg-secondary rounded-lg font-medium text-sm">
                <div className="col-span-2">Item Description</div>
                <div className="text-center">Opening</div>
                <div className="text-center">New Stock</div>
                <div className="text-center">Issued</div>
                <div className="text-center">Damaged</div>
                <div className="text-center">Closing</div>
              </div>

              {inventory.map(item => (
                <Card key={item.id} className={item.closing_balance < 5 ? 'border-destructive/50' : ''}>
                  <CardContent className="p-4">
                    {/* Mobile Layout */}
                    <div className="md:hidden space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{item.item_description}</p>
                          {item.closing_balance < 5 && (
                            <span className="text-xs text-destructive">Low Stock</span>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEditDialog(item)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-5 gap-2 text-center text-sm">
                        <div className="bg-secondary/50 p-2 rounded">
                          <p className="text-xs text-muted-foreground">Open</p>
                          <p className="font-medium">{item.opening_balance}</p>
                        </div>
                        <div className="bg-secondary/50 p-2 rounded">
                          <p className="text-xs text-muted-foreground">New</p>
                          <p className="font-medium text-green-600">+{item.new_stock}</p>
                        </div>
                        <div className="bg-secondary/50 p-2 rounded">
                          <p className="text-xs text-muted-foreground">Issue</p>
                          <p className="font-medium text-orange-600">-{item.issued_quantity}</p>
                        </div>
                        <div className="bg-secondary/50 p-2 rounded">
                          <p className="text-xs text-muted-foreground">Dmg</p>
                          <p className="font-medium text-red-600">-{item.damaged_quantity}</p>
                        </div>
                        <div className="bg-primary/10 p-2 rounded">
                          <p className="text-xs text-muted-foreground">Close</p>
                          <p className="font-bold text-primary">{item.closing_balance}</p>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden md:grid md:grid-cols-7 gap-4 items-center">
                      <div className="col-span-2 flex items-center gap-2">
                        <span className="font-medium">{item.item_description}</span>
                        {item.closing_balance < 5 && (
                          <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded">Low</span>
                        )}
                      </div>
                      <div className="text-center">{item.opening_balance}</div>
                      <div className="text-center text-green-600">+{item.new_stock}</div>
                      <div className="text-center text-orange-600">-{item.issued_quantity}</div>
                      <div className="text-center text-red-600">-{item.damaged_quantity}</div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="font-bold text-primary text-lg">{item.closing_balance}</span>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEditDialog(item)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
