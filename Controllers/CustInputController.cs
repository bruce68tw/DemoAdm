using Base.Enums;
using Base.Models;
using Base.Services;
using BaseApi.Attributes;
using BaseApi.Services;
using BaseWeb.Controllers;
using DemoAdm.Services;
using Microsoft.AspNetCore.Mvc;

namespace DemoAdm.Controllers
{
    public class CustInputController : BaseCrudCtrl
    {
        [XgProgAuth(CrudEnum.Read)]
        public ActionResult Read()
        {
            ViewBag.Radios = new List<IdStrDto>
            {
                new() { Id = "1", Str = "選項一" },
                new() { Id = "2", Str = "選項二" },
            };
            ViewBag.Selects = new List<IdStrDto>
            {
                new() { Id = "1", Str = "選項一" },
                new() { Id = "2", Str = "選項二" },
            };
            return View();
        }

        [HttpPost]
        [XgProgAuth(CrudEnum.Read)]
        public async Task<ContentResult> GetPage(DtDto dt)
        {
            return JsonToCnt(await new CustInputRead().GetPageA(dt));
        }

        public override CustInputEdit EditSvc() => new(Ctrl);

        /*
        // 排除基底不含附件的 Action，避免與下方上傳版本產生路由歧義。
        [NonAction]
        public override Task<JsonResult> Create(string json) => base.Create(json);

        [NonAction]
        public override Task<JsonResult> Update(string key, string json) => base.Update(key, json);
        */

        [HttpPost]
        [XgProgAuth(CrudEnum.Create)]
        public async Task<JsonResult> Create(string json, IFormFile? t0_FldFile)
        {
            return Json(await EditSvc().CreateA(_Str.ToJson(json)!, t0_FldFile));
        }

        [HttpPost]
        [XgProgAuth(CrudEnum.Update)]
        public async Task<JsonResult> Update(string key, string json, IFormFile? t0_FldFile)
        {
            return Json(await EditSvc().UpdateA(key, _Str.ToJson(json)!, t0_FldFile));
        }

        /*
        [XgProgAuth(CrudEnum.View)]
        public override FileResult? ViewFile(string table, string fid, string key, string ext)
        {
            var path = Path.Combine(CustInputEdit.UploadDir, $"{fid}_{key}.{ext}");
            return _HttpFile.ViewFile(path, $"{fid}.{ext}")
                ?? PhysicalFile(_Fun.NoImagePath, "image/jpeg");
        }
        */

        [HttpPost]
        [XgProgAuth(CrudEnum.Update)]
        public async Task<string> SetHtmlImage(IFormFile file)
        {
            const string subDir = "image/CustInput";
            var fileName = await _HttpFile.SaveFileByNewIdA(file, $"{_Fun2.DirWeb}{subDir}");
            return _Fun.GetHtmlImageUrl($"{subDir}/{fileName}");
        }
    }
}

