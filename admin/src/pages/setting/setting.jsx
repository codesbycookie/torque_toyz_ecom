import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Download, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormDescription,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApi } from "@/core/contexts/api.context";
import { useAuth } from "@/core/contexts/auth.context";
import { useAsync } from "@/core/hooks/useAsync";
import { useClearError } from "@/core/hooks/useClearError";
import { settingSchema } from "@/modules/setting/setting.schema";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

const DEFAULT_HERO_BANNERS = [
  {
    id: 1,
    title: "Precision Engineering. Collector's Soul.",
    subtitle:
      "Premium 1:18 & 1:24 diecast hypercars, classic roadsters & authentic racing liveries.",
    tag: "New Arrivals 2026",
    badge: "Official Collector Drop",
    ctaText: "Explore Collection",
    ctaLink: "/products?sort=latest",
    image: "/cars/gt3_rs.jpg",
  },
  {
    id: 2,
    title: "Formula 1 & Endurance Legends",
    subtitle:
      "Championship winning beasts with aerodynamic detail, display cases & verified specs.",
    tag: "Motorsport Tier",
    badge: "Hot Picks",
    ctaText: "Shop Race Cars",
    ctaLink: "/products?search=F1",
    image: "/cars/redbull_f1.jpg",
  },
  {
    id: 3,
    title: "High-Speed RC Drifters & 4WD Crawlers",
    subtitle:
      "Proportional steering, replaceable slicks & brushless motors engineered for pure track dominance.",
    tag: "RC Performance",
    badge: "Limited Stock",
    ctaText: "View RC Fleet",
    ctaLink: "/products?sort=price-high",
    image: "/cars/rx7_lbwk.jpg",
  },
];

export default function Setting() {
  const { settings, users } = useApi();
  const { downloadDump, uploadBannerImage } = settings;
  const { theme, setTheme } = useTheme();
  const { user, setUser } = useAuth();
  const [uploadingIndex, setUploadingIndex] = useState(null);

  const form = useForm({
    resolver: zodResolver(settingSchema),
    defaultValues: {
      free_delivery: false,
      low_stock_threshold: 10,
      gst_percentage: 18,
      platform_fee: 0,
      ecom_announcement_banner: "",
      whatsapp_number: "",
      ecom_hero_banners: DEFAULT_HERO_BANNERS,
    },
  });

  const { fields: bannerFields, append: appendBanner, remove: removeBanner } = useFieldArray({
    control: form.control,
    name: "ecom_hero_banners",
  });

  // Settings fetch once on mount
  useEffect(() => {
    settings.fetch();
  }, []);

  // Populate form with real data from backend, converting nulls safely
  useEffect(() => {
    if (settings.values) {
      const savedBanners = Array.isArray(settings.values.ecom_hero_banners) &&
        settings.values.ecom_hero_banners.length > 0
        ? settings.values.ecom_hero_banners
        : DEFAULT_HERO_BANNERS;

      form.reset({
        free_delivery: Boolean(settings.values.free_delivery),
        low_stock_threshold: Number(settings.values.low_stock_threshold ?? 10),
        gst_percentage: Number(settings.values.gst_percentage ?? 18),
        platform_fee: Number(settings.values.platform_fee ?? 0),
        ecom_announcement_banner: settings.values.ecom_announcement_banner || "",
        whatsapp_number: settings.values.whatsapp_number || "",
        ecom_hero_banners: savedBanners,
      });
    }
  }, [settings.values]);

  const { run, loading, ErrorAlert, clearError } = useAsync(settings.save);
  useClearError(form, clearError);

  const onSubmit = async (values) => {
    try {
      await run(values);
      form.reset(values);
    } catch {
      // Error is handled by useAsync and ErrorAlert
    }
  };

  const onInvalid = (errors) => {
    console.error("[settings] Validation errors:", errors);
    const firstMsg = Object.values(errors)[0]?.message;
    if (firstMsg) {
      toast.error(firstMsg);
    } else if (errors.ecom_hero_banners) {
      toast.error("Please complete all required fields for every hero banner slide");
    }
  };

  const handleBannerFileChange = async (index, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      setUploadingIndex(index);
      const url = await uploadBannerImage(file);
      form.setValue(`ecom_hero_banners.${index}.image`, url, {
        shouldDirty: true,
        shouldValidate: true,
      });
    } catch {
      // Error toast is already handled by uploadBannerImage
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleThemeChange = async (newTheme) => {
    setTheme(newTheme);
    if (user && user._id) {
      try {
        if (users?.crud?.edit) {
          await users.crud.edit(user._id, { theme: newTheme });
        }
        setUser({ ...user, theme: newTheme });
        toast.success("Theme preference saved");
      } catch (error) {
        toast.error("Failed to save theme preference");
      }
    }
  };

  return (
    <div className="w-full h-full flex flex-col">
      <div className="px-6 py-5 border-b">
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage general site configuration and your preferences
        </p>
      </div>

      <div className="flex-1 flex flex-col overflow-y-auto">
        <div className="flex-1 px-6 py-6 max-w-3xl w-full space-y-0">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
            <div className="md:col-span-1">
              <h3 className="text-base font-medium">Appearance</h3>
              <p className="text-[0.8rem] text-muted-foreground">
                Customize your UI theme preference.
              </p>
            </div>
            <div className="md:col-span-2 flex gap-4">
              <Button 
                variant={theme === 'light' ? 'default' : 'outline'} 
                onClick={() => handleThemeChange('light')}
              >
                Light
              </Button>
              <Button 
                variant={theme === 'dark' ? 'default' : 'outline'} 
                onClick={() => handleThemeChange('dark')}
              >
                Dark
              </Button>
              <Button 
                variant={theme === 'system' ? 'default' : 'outline'} 
                onClick={() => handleThemeChange('system')}
              >
                System
              </Button>
            </div>
          </div>

          <Separator />

          <Form {...form}>
            <form id="settings-form" onSubmit={form.handleSubmit(onSubmit, onInvalid)}>
              {/* Orders & Fulfillment Controls */}
              <div className="py-2">
                <h2 className="text-lg font-semibold tracking-tight text-primary">Orders & Delivery Settings</h2>
                <p className="text-sm text-muted-foreground">Configure shipping fees, stock alerts, and taxation rules.</p>
              </div>

              <FormField
                control={form.control}
                name="free_delivery"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                    <div className="md:col-span-1">
                      <FormLabel className="text-base">Free Delivery</FormLabel>
                      <FormDescription>
                        When enabled, shipping charges are free of cost across all orders.
                      </FormDescription>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Separator />

              <FormField
                control={form.control}
                name="low_stock_threshold"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                    <div className="md:col-span-1">
                      <FormLabel className="text-base">Low Stock Threshold</FormLabel>
                      <FormDescription>
                        Products at or below this stock count are flagged as low stock.
                      </FormDescription>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <FormControl>
                        <Input type="number" placeholder="10" {...field} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Separator />

              <FormField
                control={form.control}
                name="gst_percentage"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                    <div className="md:col-span-1">
                      <FormLabel className="text-base">GST Percentage (%)</FormLabel>
                      <FormDescription>
                        Tax rate applied to customer orders at checkout.
                      </FormDescription>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="18" {...field} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Separator />

              <FormField
                control={form.control}
                name="platform_fee"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                    <div className="md:col-span-1">
                      <FormLabel className="text-base">Platform Fee (₹)</FormLabel>
                      <FormDescription>
                        Fixed platform fee applied to every customer order. Set to 0 to disable.
                      </FormDescription>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <FormControl>
                        <Input type="number" step="0.01" min="0" placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Separator />

              {/* E-Commerce Features Control */}
              <div className="py-2">
                <h2 className="text-lg font-semibold tracking-tight text-primary">Storefront & E-Commerce Controls</h2>
                <p className="text-sm text-muted-foreground">Manage storefront announcement banner.</p>
              </div>

              <FormField
                control={form.control}
                name="ecom_announcement_banner"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                    <div className="md:col-span-1">
                      <FormLabel className="text-base">Announcement Banner</FormLabel>
                      <FormDescription>
                        Top ticker banner text visible to all visitors across the storefront.
                      </FormDescription>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <FormControl>
                        <Input placeholder="⚡ SPECIAL OFFER: Get 10% off + Free Shipping..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Separator />

              <FormField
                control={form.control}
                name="whatsapp_number"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                    <div className="md:col-span-1">
                      <FormLabel className="text-base">WhatsApp Number</FormLabel>
                      <FormDescription>
                        Phone number (with country code, e.g. 919876543210) for &quot;Ask through WhatsApp&quot; products.
                      </FormDescription>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <FormControl>
                        <Input placeholder="919876543210" {...field} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Separator />

              {/* Hero Banners Control */}
              <div className="py-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-medium">Home Hero Banners</h3>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Manage the carousel slides, photos, headings, and CTA buttons on the storefront home page.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      appendBanner({
                        id: Date.now(),
                        title: "",
                        subtitle: "",
                        tag: "",
                        badge: "",
                        ctaText: "Explore Collection",
                        ctaLink: "/products",
                        image: "",
                      })
                    }
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Add Slide
                  </Button>
                </div>

                <div className="space-y-4">
                  {bannerFields.map((fieldItem, index) => {
                    const imageUrl = form.watch(`ecom_hero_banners.${index}.image`);
                    const isUploading = uploadingIndex === index;

                    return (
                      <div
                        key={fieldItem.id}
                        className="rounded-xl border bg-card p-4 space-y-4"
                      >
                        <div className="flex items-center justify-between border-b pb-2.5">
                          <span className="text-sm font-semibold">
                            Slide #{index + 1}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={bannerFields.length <= 1}
                            onClick={() => removeBanner(index)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remove
                          </Button>
                        </div>

                        {/* Image Upload & Preview */}
                        <FormField
                          control={form.control}
                          name={`ecom_hero_banners.${index}.image`}
                          render={() => (
                            <FormItem className="space-y-2">
                              <FormLabel className="text-xs font-medium">Banner Image</FormLabel>
                              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                                <div className="relative w-full sm:w-56 aspect-video rounded-lg border overflow-hidden bg-muted flex items-center justify-center shrink-0">
                                  {imageUrl ? (
                                    <img
                                      src={imageUrl}
                                      alt={`Slide ${index + 1}`}
                                      className="size-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-xs text-muted-foreground">
                                      No image selected
                                    </span>
                                  )}
                                  {isUploading && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                      <Loader2 className="h-5 w-5 animate-spin text-white" />
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-2">
                                  <label
                                    htmlFor={`hero-banner-upload-${index}`}
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md border bg-background hover:bg-muted text-xs font-medium cursor-pointer transition-colors"
                                  >
                                    <ImagePlus className="h-4 w-4" />
                                    <span>{imageUrl ? "Change Photo" : "Upload Photo"}</span>
                                  </label>
                                  <input
                                    id={`hero-banner-upload-${index}`}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={isUploading}
                                    onChange={(e) => handleBannerFileChange(index, e)}
                                  />
                                  <p className="text-[11px] text-muted-foreground">
                                    Recommended: wide landscape image (JPG, PNG, WEBP).
                                  </p>
                                </div>
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Title & Subtitle */}
                        <div className="grid grid-cols-1 gap-3">
                          <FormField
                            control={form.control}
                            name={`ecom_hero_banners.${index}.title`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs font-medium">Title</FormLabel>
                                <FormControl>
                                  <Input placeholder="Enter slide headline" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`ecom_hero_banners.${index}.subtitle`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs font-medium">Subtitle</FormLabel>
                                <FormControl>
                                  <Textarea
                                    rows={2}
                                    placeholder="Enter slide description"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {/* Badge, Tag & CTA */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FormField
                            control={form.control}
                            name={`ecom_hero_banners.${index}.badge`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs font-medium">Badge</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. Official Collector Drop" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`ecom_hero_banners.${index}.tag`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs font-medium">Tag</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. New Arrivals 2026" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`ecom_hero_banners.${index}.ctaText`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs font-medium">CTA Button Text</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. Explore Collection" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`ecom_hero_banners.${index}.ctaLink`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs font-medium">CTA Button Link</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. /products?sort=latest" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6 items-start">
                <div className="md:col-span-1">
                  <h3 className="text-base font-medium">Database Backup</h3>
                  <p className="text-[0.8rem] text-muted-foreground">
                    Download a full dump of the current database.
                  </p>
                </div>
                <div className="md:col-span-2">
                  <Button type="button" variant="outline" onClick={downloadDump}>
                    <Download className="mr-2 h-4 w-4" />
                    Download Backup
                  </Button>
                </div>
              </div>

              {ErrorAlert}
            </form>
          </Form>
        </div>

        <div className="border-t px-6 py-4 flex justify-end sticky bottom-0 bg-background">
          <Button type="submit" form="settings-form" loading={loading} loadingText="Saving..">
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
