using Base.Models;
using Base.Services;
using BaseApi.Services;
using BaseWeb.Models;
using BaseWeb.Services;
using Newtonsoft.Json.Linq;

namespace DemoAdm.Services
{
    public class CustInputEdit(string ctrl) : BaseEditSvc(ctrl)
    {
        public static string UploadDir => _Fun.GetUploadPath("CustInput");

        override public EditDto GetDto()
        {
            return new EditDto
            {
				Table = "dbo.CustInput",
                PkeyFid = "Id",
                Col4 = null,
                AutoIdLen = 0,  //表示新增時可傳入主key
                ReadSql = "select *, FldText as FldRead from dbo.CustInput where Id=@Id",
                Items =
                [
                    new() { Fid = "Id" },
                    new() { Fid = "FldCheck" },
                    new() { Fid = "FldDate" },
                    new() { Fid = "FldDt" },
                    new() { Fid = "FldDec" },
                    new() { Fid = "FldInt" },
                    new() { Fid = "FldFile" },
                    new() { Fid = "FldHtml", IsHtml = true },
					new() { Fid = "FldRadio" },
                    new() { Fid = "FldSelect" },
                    new() { Fid = "FldTextarea", Required = true },
                    new() { Fid = "FldText", Required = true },
                ],
            };
        }

        public async Task<ResultDto> CreateA(JObject json, IFormFile? t0_FldFile)
        {
            var service = EditSvc();
            var result = await base.CreateA(json);
            if (_Valid.ResultStatus(result) && t0_FldFile != null)
                await _HttpFile.SaveCrudFileA(json, service.GetNewKeyJson(), UploadDir, t0_FldFile, nameof(t0_FldFile));
            return result;
        }

        public async Task<ResultDto> UpdateA(string key, JObject json, IFormFile? t0_FldFile)
        {
            var service = EditSvc();
            var result = await base.UpdateA(key, json);
            if (_Valid.ResultStatus(result) && t0_FldFile != null)
                await _HttpFile.SaveCrudFileA(json, service.GetNewKeyJson(), UploadDir, t0_FldFile, nameof(t0_FldFile));
            return result;
        }

    } //class
}


