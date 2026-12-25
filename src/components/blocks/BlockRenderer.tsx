import type { BlockData } from '@/lib/blocks/types';
import type { BreadcrumbEntry, BlogPost } from '@/lib/page-utils';

import HeroBlock from './HeroBlock';
import SearchBlock from './SearchBlock';
import BreadcrumbBlock from './BreadcrumbBlock';
import BlogListBlock from './BlogListBlock';
import BlogPostCardBlock from './BlogPostCardBlock';
import TextBlock from './TextBlock';
import ImageBlock from './ImageBlock';
import MarkdownBlock from './MarkdownBlock';
import ButtonLinkBlock from './ButtonLinkBlock';
import ButtonBlock from './ButtonBlock';
import ColumnBlock from './ColumnBlock';
import GalleryBlock from './GalleryBlock';
import DropdownBlock from './DropdownBlock';
import EmailButtonBlock from './EmailButtonBlock';
import GridColumn from './GridColumn';
import FlexibleImageTextBlock from './FlexibleImageTextBlock';
import TextWithButtonBlock from './TextWithButtonBlock';
import CardBlock from './CardBlock';
import IconCardBlock from './IconCardBlock';
import IconColumn from './IconColumn';
import ContactFormBlock from './ContactFormBlock';
import CTABannerBlock from './CTABannerBlock';
import StatsBlock from './StatsBlock';
import VideoBlock from './VideoBlock';
import SpacerBlock from './SpacerBlock';
import DividerBlock from './DividerBlock';
import LogoStripBlock from './LogoStripBlock';
import MapBlock from './MapBlock';
import AccordionBlock from './AccordionBlock';
import BannerBlock from './BannerBlock';
import CountdownBlock from './CountdownBlock';
import PricingBlock from './PricingBlock';
import SocialProofBlock from './SocialProofBlock';
import TabsBlock from './TabsBlock';
import TeamBlock from './TeamBlock';
import TestimonialsBlock from './TestimonialsBlock';
import TimelineBlock from './TimelineBlock';
import TrustBadgesBlock from './TrustBadgesBlock';
import NewsletterBlock from './NewsletterBlock';
import TableBlock from './TableBlock';
import OpeningHoursBlock from './OpeningHoursBlock';
import MenuBlock from './MenuBlock';
import FeatureGridBlock from './FeatureGridBlock';
import FeatureListBlock from './FeatureListBlock';
import CodeBlock from './CodeBlock';
import AudioBlock from './AudioBlock';
import QRCodeBlock from './QRCodeBlock';
import BrixGridDemoBlock from './BrixGridDemoBlock';
import LottieBlock from './LottieBlock';
import CookieBannerBlock from './CookieBannerBlock';
import BeforeAfterBlock from './BeforeAfterBlock';
import FAQBlock from './FAQBlock';
import FloatingChatBlock from './FloatingChatBlock';
import FullColumnBlock from './FullColumnBlock';
import ChatBlock from './ChatBlock';
import ExistingProductsBlock from './ExistingProductsBlock';
import ProductCardBlock from './ProductCardBlock';
import ProductsGalleryBlock from './ProductsGalleryBlock';

interface RawChild {
  id: string;
  type: string;
  jsonData: string | null;
}

interface BlockRendererProps {
  type: string;
  data: BlockData;
  blockId?: string;
  blocks?: RawChild[];
  /** Only consumed by BreadcrumbBlock — precomputed by the page route from the page hierarchy. */
  breadcrumb?: BreadcrumbEntry[];
  /** Only consumed by BlogListBlock — the blog pages, loaded by the page route. */
  posts?: BlogPost[];
}

function renderChildren(blocks: RawChild[] | undefined) {
  return (blocks ?? []).map(child => {
    const childData: BlockData = child.jsonData ? JSON.parse(child.jsonData) : {};
    return <BlockRenderer key={child.id} type={child.type} data={childData} blockId={child.id} />;
  });
}

export default function BlockRenderer({ type, data, blockId, blocks, breadcrumb, posts }: BlockRendererProps) {
  switch (type) {
    case 'HeroBlock':         return <HeroBlock data={data} blockId={blockId} />;
    case 'SearchBlock':       return <SearchBlock data={data} />;
    case 'BreadcrumbBlock':   return <BreadcrumbBlock data={data} trail={breadcrumb ?? []} />;
    case 'BlogListBlock':     return <BlogListBlock data={data} blogPages={posts} />;
    case 'BlogPostCardBlock': return <BlogPostCardBlock data={data} />;
    case 'TextBlock':         return <TextBlock data={data} blockId={blockId} />;
    case 'ImageBlock':        return <ImageBlock data={data} />;
    case 'MarkdownBlock':     return <MarkdownBlock data={data} />;
    case 'ButtonLinkBlock':   return <ButtonLinkBlock data={data} />;
    case 'ButtonBlock':       return <ButtonBlock data={data} />;
    case 'DropdownBlock':     return <DropdownBlock data={data} />;
    case 'EmailButtonBlock':  return <EmailButtonBlock data={data} />;
    case 'FlexibleImageTextBlock': return <FlexibleImageTextBlock data={data} />;
    case 'TextWithButtonBlock':    return <TextWithButtonBlock data={data} />;
    case 'CardBlock':         return <CardBlock data={data} blockId={blockId} />;
    case 'IconCardBlock':     return <IconCardBlock data={data} blockId={blockId} />;
    case 'ContactFormBlock':  return <ContactFormBlock data={data} />;
    case 'CTABannerBlock':    return <CTABannerBlock data={data} blockId={blockId} />;
    case 'StatsBlock':        return <StatsBlock data={data} blockId={blockId} />;
    case 'VideoBlock':        return <VideoBlock data={data} />;
    case 'SpacerBlock':       return <SpacerBlock data={data} />;
    case 'DividerBlock':      return <DividerBlock data={data} />;
    case 'LogoStripBlock':    return <LogoStripBlock data={data} />;
    case 'MapBlock':          return <MapBlock data={data} />;
    case 'BannerBlock':       return <BannerBlock data={data} />;
    case 'CountdownBlock':    return <CountdownBlock data={data} />;
    case 'SocialProofBlock':  return <SocialProofBlock data={data} />;

    case 'ColumnBlock': {
      const renderedChildren = renderChildren(blocks);
      return <ColumnBlock data={data} renderedChildren={renderedChildren} />;
    }
    case 'GridColumn': {
      const renderedChildren = renderChildren(blocks);
      return <GridColumn data={data} renderedChildren={renderedChildren} />;
    }
    case 'IconColumn': {
      const renderedChildren = renderChildren(blocks);
      return <IconColumn data={data} renderedChildren={renderedChildren} />;
    }

    case 'GalleryBlock':      return <GalleryBlock data={data} blocks={blocks} />;
    case 'AccordionBlock':    return <AccordionBlock data={data} blocks={blocks} />;
    case 'PricingBlock':      return <PricingBlock data={data} blocks={blocks} />;
    case 'TabsBlock':         return <TabsBlock data={data} blocks={blocks} />;
    case 'TeamBlock':         return <TeamBlock data={data} blocks={blocks} />;
    case 'TestimonialsBlock': return <TestimonialsBlock data={data} blocks={blocks} />;
    case 'TimelineBlock':     return <TimelineBlock data={data} blocks={blocks} />;
    case 'FAQBlock':          return <FAQBlock data={data} blocks={blocks} blockId={blockId} />;
    case 'ProductCardBlock':  return <ProductCardBlock data={data} />;
    case 'ProductsGalleryBlock': return <ProductsGalleryBlock data={data} blocks={blocks} />;

    case 'FullColumnBlock': {
      const renderedChildren = renderChildren(blocks);
      return <FullColumnBlock data={data} renderedChildren={renderedChildren} />;
    }

    case 'TrustBadgesBlock':    return <TrustBadgesBlock data={data} />;
    case 'NewsletterBlock':     return <NewsletterBlock data={data} />;
    case 'TableBlock':          return <TableBlock data={data} />;
    case 'OpeningHoursBlock':   return <OpeningHoursBlock data={data} />;
    case 'MenuBlock':           return <MenuBlock data={data} />;
    case 'FeatureGridBlock':    return <FeatureGridBlock data={data} blockId={blockId} />;
    case 'FeatureListBlock':    return <FeatureListBlock data={data} />;
    case 'CodeBlock':           return <CodeBlock data={data} />;
    case 'AudioBlock':          return <AudioBlock data={data} />;
    case 'QRCodeBlock':         return <QRCodeBlock data={data} />;
    case 'BrixGridDemoBlock':   return <BrixGridDemoBlock data={data} />;
    case 'LottieBlock':         return <LottieBlock data={data} />;
    case 'CookieBannerBlock':   return <CookieBannerBlock data={data} />;
    case 'BeforeAfterBlock':    return <BeforeAfterBlock data={data} />;
    case 'FloatingChatBlock':   return <FloatingChatBlock data={data} blockId={blockId} />;
    case 'ChatBlock':           return <ChatBlock data={data} blockId={blockId} />;
    case 'ExistingProductsBlock': return <ExistingProductsBlock data={data} />;

    default:
      return (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 text-sm">
          Unknown block: <strong>{type}</strong>
        </div>
      );
  }
}
