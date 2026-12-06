class MeDto {
    init: () => void;
    hasRead?: boolean;  //只能正向取值判斷
    hasEdit?: boolean;  //只能正向取值判斷
    crudR?: CrudR;
    divRead?: HtmlElmN;
    rform?: HtmlElmN;
    rform2?: HtmlElmN;
    crudE?: CrudE;
    divEdit?: HtmlElmN;
    edit0?: EditOne;
    eform0?: HtmlElmN;
    fnWhenFind?: () => boolean;
    fnAfterFind?: (result: any) => void;
    fnAfterSwap?: (toRead: boolean) => void;
    fnWhenSave?: (fun: FunEstr) => string;
    fnWhenSave2?: (fun: FunEstr, json: Json) => string;
    fnAfterSave?: () => void;
    fnAfterOpenEdit?: (fun: FunEstr, json: Json) => void;
    fnGetJsonAndEditA?: (fun: string, key: StrNum) => Promise<boolean>;
    fnViewFileA?: (table: string, fid: string) => Promise<void>;
}
window.MeDto = MeDto;