import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { PublicService } from './public.service';

@ApiTags('public-v1')
@Controller('v1')
export class PublicController {
  constructor(private readonly pub: PublicService) {}

  private resolveLang(lang?: string): 'id' | 'en' {
    return lang === 'en' ? 'en' : 'id';
  }

  @Get('puak')
  listPuak(@Query('lang') lang?: string, @Res({ passthrough: true }) reply?: FastifyReply) {
    reply?.header('Vary', 'Accept-Language');
    return { items: this.pub.getPuakList(this.resolveLang(lang)) };
  }

  @Get('puak/:slug')
  getPuak(@Param('slug') slug: string, @Query('lang') lang?: string, @Res({ passthrough: true }) reply?: FastifyReply) {
    reply?.header('Vary', 'Accept-Language');
    return this.pub.getPuakDetail(slug, this.resolveLang(lang));
  }

  @Get('places')
  listPlaces(
    @Query('bbox') bbox?: string,
    @Query('zoom') zoom?: string,
    @Query('layers') layers?: string,
    @Query('puak') puak?: string,
    @Query('include_cross_puak') includeCrossPuak?: string,
    @Query('lang') lang?: string,
    @Res({ passthrough: true }) reply?: FastifyReply,
  ) {
    reply?.header('Vary', 'Accept-Language');
    return this.pub.getPlaces({
      bbox,
      zoom: zoom ? Number(zoom) : undefined,
      layers,
      puak,
      includeCrossPuak: includeCrossPuak === 'false' ? false : true,
      lang: this.resolveLang(lang),
    });
  }

  @Get('places/:slug')
  getPlace(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getPlaceDetail(slug, this.resolveLang(lang));
  }

  @Get('places/:slug/content')
  getPlaceContent(
    @Param('slug') slug: string,
    @Query('type') type?: string,
    @Query('cursor') cursor?: string,
    @Query('lang') lang?: string,
  ) {
    return this.pub.getPlaceContent(slug, type, cursor, this.resolveLang(lang));
  }

  @Get('clans')
  listClans(
    @Query('puak') puak?: string,
    @Query('q') q?: string,
    @Query('initial') initial?: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.pub.getClans({ puak, q, initial, cursor });
  }

  @Get('clans/:slug')
  getClan(@Param('slug') slug: string) {
    return this.pub.getClanDetail(slug);
  }

  @Get('clans/:slug/tree')
  getClanTree(@Param('slug') slug: string) {
    return this.pub.getClanTree(slug);
  }

  @Get('customs')
  listCustoms(
    @Query('puak') puak?: string,
    @Query('category') category?: string,
    @Query('lang') lang?: string,
  ) {
    return this.pub.getCustoms({ puak, category, lang: this.resolveLang(lang) });
  }

  @Get('customs/:slug')
  getCustom(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getCustomDetail(slug, this.resolveLang(lang));
  }

  @Get('songs')
  listSongs(@Query('puak') puak?: string) {
    return this.pub.getSongs({ puak });
  }

  @Get('songs/:slug')
  getSong(@Param('slug') slug: string) {
    return this.pub.getSongDetail(slug);
  }

  @Get('songs/:slug/lyrics')
  getSongLyrics(@Param('slug') slug: string) {
    return this.pub.getSongLyrics(slug);
  }

  @Get('history')
  listHistory(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getHistory({ puak, lang: this.resolveLang(lang) });
  }

  @Get('history/:slug')
  getHistoryDetail(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getHistoryDetail(slug, this.resolveLang(lang));
  }

  @Get('ulos')
  listUlos(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getUlos({ puak, lang: this.resolveLang(lang) });
  }

  @Get('ulos/:slug')
  getUlos(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getUlosDetail(slug, this.resolveLang(lang));
  }

  @Get('dishes')
  listDishes(@Query('puak') puak?: string, @Query('dietary') dietary?: string, @Query('lang') lang?: string) {
    return this.pub.getDishes({ puak, dietary, lang: this.resolveLang(lang) });
  }

  @Get('dishes/:slug')
  getDish(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getDishDetail(slug, this.resolveLang(lang));
  }

  @Get('tourism')
  listTourism(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getTourismRoutes({ puak, lang: this.resolveLang(lang) });
  }

  @Get('tourism/:slug')
  getTourism(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getTourismRouteDetail(slug, this.resolveLang(lang));
  }

  @Get('figures')
  listFigures(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getFigures({ puak, lang: this.resolveLang(lang) });
  }

  @Get('figures/:slug')
  getFigure(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getFigureDetail(slug, this.resolveLang(lang));
  }

  @Get('houses')
  listHouses(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getHouses({ puak, lang: this.resolveLang(lang) });
  }

  @Get('houses/:slug')
  getHouse(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getHouseDetail(slug, this.resolveLang(lang));
  }

  @Get('glossary')
  listGlossary(@Query('puak') puak?: string, @Query('q') q?: string, @Query('lang') lang?: string) {
    return this.pub.getGlossary({ puak, q, lang: this.resolveLang(lang) });
  }

  @Get('glossary/:slug')
  getGlossaryTerm(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getGlossaryDetail(slug, this.resolveLang(lang));
  }

  @Get('guided-tours')
  listGuidedTours(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getGuidedTours({ puak, lang: this.resolveLang(lang) });
  }

  @Get('guided-tours/:slug')
  getGuidedTour(@Param('slug') slug: string, @Query('lang') lang?: string) {
    return this.pub.getGuidedTourDetail(slug, this.resolveLang(lang));
  }

  @Get('quiz')
  getQuiz(@Query('puak') puak?: string, @Query('lang') lang?: string) {
    return this.pub.getQuiz({ puak, lang: this.resolveLang(lang) });
  }

  @Post('quiz/answers')
  @HttpCode(200)
  submitQuizAnswers(@Body() body: unknown, @Req() req: FastifyRequest, @Query('lang') lang?: string) {
    return this.pub.submitQuizAnswers(body, req.ip, this.resolveLang(lang));
  }

  @Get('gallery')
  listGallery(
    @Query('puak') puak?: string,
    @Query('type') mediaType?: string,
    @Query('lang') lang?: string,
  ) {
    return this.pub.getGallery({ puak, mediaType, lang: this.resolveLang(lang) });
  }

  @Post('kinship/check')
  @HttpCode(200)
  checkKinship(@Body() body: unknown) {
    return this.pub.checkKinship(body);
  }

  @Post('script/convert')
  @HttpCode(200)
  convertScript(@Body() body: unknown, @Query('variant') variant?: string) {
    return this.pub.convertScript(body, variant);
  }

  @Get('search')
  search(
    @Query('q') q = '',
    @Query('type') type?: string,
    @Query('puak') puak?: string,
    @Query('cursor') cursor?: string,
    @Query('lang') lang?: string,
  ) {
    return this.pub.searchGlobalPg({ q, type, puak, cursor, lang: this.resolveLang(lang) });
  }

  @Post('corrections')
  @HttpCode(201)
  submitCorrection(@Body() body: unknown, @Req() req: FastifyRequest) {
    return this.pub.submitCorrectionPg(body, req.ip);
  }
}
