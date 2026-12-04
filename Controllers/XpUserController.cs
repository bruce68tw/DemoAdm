using Base.Models;
using BaseApi.Attributes;
using BaseWeb.Services;
using Microsoft.AspNetCore.Mvc;

namespace DemoAdm.Controllers
{
    public class XpUserController : MyCrudCtrl
    {
        public async Task<ActionResult> Read()
        {
            return await new XgUserRead().ReadA(this, false);
        }

        [HttpPost]
        public async Task<ContentResult> GetPage(DtDto dt)
        {
            return JsonToCnt(await new XgUserRead().GetPageA(Ctrl, dt));
        }

        public override XgUserEdit EditSvc()
        {
            return new XgUserEdit(Ctrl);
        }

        /*
        [HttpPost]
        public async Task<JsonResult> Create(string json)
        {
            return Json(await EditSvc().CreateA(_Str.ToJson(json)!));
        }

        [HttpPost]
        public async Task<ContentResult> GetUpdJson(string key)
        {
            return JsonToCnt(await EditSvc().GetUpdJsonA(key));
        }

        [HttpPost]
        public async Task<JsonResult> Update(string key, string json)
        {
            return Json(await EditSvc().UpdateA(key, _Str.ToJson(json)!));
        }

        [HttpPost]
        public async Task<JsonResult> Delete(string key)
        {
            return Json(await EditSvc().DeleteA(key));
        }

        [HttpPost]
        public async Task<ContentResult> GetViewJson(string key)
        {
            return JsonToCnt(await EditSvc().GetViewJsonA(key));
        }
        */

    }//class
}
